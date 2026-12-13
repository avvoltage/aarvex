"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { destroyImage, isOwnImage } from "@/lib/cloudinary";
import { authorize } from "@/modules/auth/admin";
import { logAudit } from "@/modules/auth/audit";
import { slugify } from "@/modules/products/slug";
import { parseSpecs, productFormSchema } from "./product-schema";

export type ProductFormState = { ok?: boolean; message?: string; errors?: Record<string, string> } | undefined;

const isUnique = (e: unknown) => (e as { code?: string })?.code === "P2002";
// The failing column is reported differently by different Prisma drivers, so search the whole error detail.
const uniqueField = (e: unknown) => JSON.stringify((e as { meta?: unknown })?.meta ?? {});

/** Creates or updates a product with its images and category-specific specs, all in one transaction. */
export async function saveProductAction(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const actor = await authorize("products:write");
  if (!actor) return { ok: false, message: "You don’t have permission to do this." };

  const parsed = productFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const v = parsed.data;

  const category = await db.category.findUnique({ where: { id: v.categoryId }, include: { attributes: true } });
  if (!category) return { ok: false, message: "That category doesn’t exist.", errors: { categoryId: "Choose a category." } };

  const { entries, errors: specErrors } = parseSpecs((n) => formData.get(n) as string | null, category.attributes);
  if (Object.keys(specErrors).length) return { ok: false, message: "Please fix the highlighted specifications.", errors: specErrors };

  if (v.images.some((i) => !isOwnImage(i.url, i.publicId))) return { ok: false, message: "One of the images isn’t from our image library. Upload it again.", errors: { images: "Upload images with the uploader." } };

  const existing = v.productId ? await db.product.findUnique({ where: { id: v.productId }, include: { images: true } }) : null;
  if (v.productId && !existing) return { ok: false, message: "This product no longer exists." };

  try {
    const productId = await db.$transaction(async (tx) => {
      let brandId = v.brandId;
      if (v.newBrand) {
        const brand = await tx.brand.upsert({ where: { name: v.newBrand }, update: {}, create: { name: v.newBrand, slug: slugify(v.newBrand) || `brand-${Date.now()}` } });
        brandId = brand.id;
      }
      if (!brandId || !(await tx.brand.findUnique({ where: { id: brandId }, select: { id: true } }))) throw new Error("BRAND");

      const data = {
        sku: v.sku, slug: v.slug, name: v.name, model: v.model ?? null, description: v.description ?? null,
        brandId, categoryId: v.categoryId, price: v.price, regularPrice: v.regularPrice ?? null,
        warrantyMonths: v.warrantyMonths, condition: v.condition, status: v.status, isFeatured: v.isFeatured,
      };
      const images = v.images.map((im, i) => ({ url: im.url, publicId: im.publicId, alt: im.alt ?? null, sortOrder: i }));
      const specs = entries.map((e) => ({ attributeId: e.attributeId, value: e.value, numericValue: e.numericValue }));

      if (existing) {
        await tx.product.update({ where: { id: existing.id }, data });
        await tx.productImage.deleteMany({ where: { productId: existing.id } });
        await tx.productImage.createMany({ data: images.map((i) => ({ ...i, productId: existing.id })) });
        await tx.productSpec.deleteMany({ where: { productId: existing.id } });
        await tx.productSpec.createMany({ data: specs.map((s) => ({ ...s, productId: existing.id })) });
        await logAudit(actor, { action: "product.updated", entityType: "Product", entityId: existing.id, metadata: { sku: v.sku } }, undefined, tx);
        return existing.id;
      }

      const created = await tx.product.create({ data: { ...data, images: { create: images }, specs: { create: specs } }, select: { id: true } });
      const inv = await tx.inventory.create({ data: { productId: created.id, available: v.initialStock }, select: { id: true } });
      if (v.initialStock > 0) await tx.stockMovement.create({ data: { inventoryId: inv.id, type: "RESTOCK", quantity: v.initialStock, reason: "Initial stock", adminId: actor.adminId } });
      await logAudit(actor, { action: "product.created", entityType: "Product", entityId: created.id, metadata: { sku: v.sku } }, undefined, tx);
      return created.id;
    });

    // Delete images that were removed from the product (best effort, after the save succeeded).
    if (existing) {
      const kept = new Set(v.images.map((i) => i.publicId));
      await Promise.all(existing.images.filter((i) => i.publicId && !kept.has(i.publicId)).map((i) => destroyImage(i.publicId!)));
    }

    revalidatePath("/admin/products");
    revalidatePath("/shop");
    revalidatePath(`/products/${v.slug}`);
    if (!existing) redirect(`/admin/products/${productId}/edit?created=1`);
    return { ok: true, message: "Product saved." };
  } catch (e) {
    if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e; // let the redirect through
    if (isUnique(e)) {
      const t = uniqueField(e);
      if (t.includes("sku")) return { ok: false, message: "Please fix the highlighted fields.", errors: { sku: "Another product already uses this SKU." } };
      if (t.includes("slug")) return { ok: false, message: "Please fix the highlighted fields.", errors: { slug: "Another product already uses this web address." } };
    }
    if ((e as Error)?.message === "BRAND") return { ok: false, message: "Please fix the highlighted fields.", errors: { brandId: "Choose a brand or add a new one." } };
    console.error("saveProductAction failed", e);
    return { ok: false, message: "Couldn’t save the product. Please try again." };
  }
}
