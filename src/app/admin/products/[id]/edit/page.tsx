import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { db } from "@/lib/db";
import { requireAdmin } from "@/modules/auth/admin";
import { loadFormOptions } from "../../form-options";

export const metadata: Metadata = { title: "Edit product — Admin", robots: { index: false } };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdmin("products:write");
  const { id } = await params;
  const p = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, specs: true } });
  if (!p) notFound();
  const { categories, brands } = await loadFormOptions();
  const created = (await searchParams).created === "1";

  return (
    <div>
      <h1 className="mb-1 text-3xl font-extrabold">Edit product</h1>
      <p className="mb-6 text-muted">{p.name}{created && <span className="ml-2 font-semibold text-success">Created. You can keep editing.</span>}</p>
      <ProductForm
        categories={categories} brands={brands}
        initial={{
          id: p.id, name: p.name, sku: p.sku, slug: p.slug, model: p.model ?? "", description: p.description ?? "",
          categoryId: p.categoryId, brandId: p.brandId, price: Number(p.price).toFixed(2).replace(/\.00$/, ""),
          regularPrice: p.regularPrice ? Number(p.regularPrice).toFixed(2).replace(/\.00$/, "") : "",
          warrantyMonths: String(p.warrantyMonths), condition: p.condition, status: p.status, isFeatured: p.isFeatured,
          images: p.images.filter((i) => i.publicId).map((i) => ({ url: i.url, publicId: i.publicId!, alt: i.alt ?? "" })),
          specs: Object.fromEntries(p.specs.map((s) => [s.attributeId, s.value])),
        }}
      />
    </div>
  );
}
