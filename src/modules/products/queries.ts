import "server-only";
import { db } from "@/lib/db";
import { toSummary } from "./mapper";
import { PAGE_SIZE, orderByFor, type ListParams, type Sort } from "./schemas";

const card = {
  brand: { select: { name: true } },
  category: { select: { slug: true, name: true } },
  inventory: { select: { available: true, reserved: true } },
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true } },
};

/** Published products matching the filters, one page at a time. */
export async function listProducts(p: ListParams) {
  const ci = (v: string) => ({ contains: v, mode: "insensitive" as const });
  const price = {
    ...(p.minPrice !== undefined && { gte: p.minPrice }),
    ...(p.maxPrice !== undefined && { lte: p.maxPrice }),
  };
  const where = {
    status: "PUBLISHED" as const,
    ...(p.q && {
      OR: [
        { name: ci(p.q) }, { sku: ci(p.q) }, { model: ci(p.q) },
        { brand: { name: ci(p.q) } }, { category: { name: ci(p.q) } },
      ],
    }),
    ...(p.categories.length && { category: { slug: { in: p.categories } } }),
    ...(p.brands.length && { brand: { slug: { in: p.brands } } }),
    ...(Object.keys(price).length && { price }),
    // Discounted products are the ones with a regular price above the selling price.
    ...(p.onSale && { regularPrice: { not: null } }),
    ...(p.inStock && { inventory: { is: { available: { gt: 0 } } } }),
    ...(p.minRating && { ratingAverage: { gte: p.minRating } }),
  };
  const [total, rows] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({ where, orderBy: orderByFor(p.sort), skip: (p.page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: card }),
  ]);
  return { total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), products: rows.map(toSummary) };
}

/** Homepage groups: best sellers, newest, and the featured/top-rated picks as "trending". */
export async function homeProducts() {
  const get = (sort: Sort) =>
    db.product
      .findMany({ where: { status: "PUBLISHED" }, orderBy: orderByFor(sort), take: 4, include: card })
      .then((r) => r.map(toSummary));
  const [best, fresh, trending] = await Promise.all([get("popular"), get("newest"), get("featured")]);
  return { best, new: fresh, trending };
}

export async function listCategories() {
  const [rows, cheapest] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: { where: { status: "PUBLISHED" } } } } } }),
    db.product.groupBy({ by: ["categoryId"], where: { status: "PUBLISHED" }, _min: { price: true } }),
  ]);
  const min = new Map(cheapest.map((g) => [g.categoryId, g._min.price ? Number(g._min.price) : null]));
  return rows.map((c) => ({ slug: c.slug, name: c.name, count: c._count.products, minPrice: min.get(c.id) ?? null }));
}

/** Products shown in the home page slider: featured first, then best sellers. */
export async function heroProducts() {
  const rows = await db.product.findMany({ where: { status: "PUBLISHED" }, orderBy: orderByFor("featured"), take: 4, include: card });
  return rows.map(toSummary);
}

export async function listBrands() {
  const rows = await db.brand.findMany({ where: { products: { some: { status: "PUBLISHED" } } }, orderBy: { name: "asc" } });
  return rows.map((b) => ({ slug: b.slug, name: b.name }));
}

export async function getCategory(slug: string) {
  return db.category.findUnique({ where: { slug }, select: { slug: true, name: true } });
}

/** Full product page data, or null when it doesn't exist or isn't published. */
export async function getProductBySlug(slug: string) {
  const p = await db.product.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      brand: true,
      category: true,
      inventory: true,
      images: { orderBy: { sortOrder: "asc" } },
      specs: { include: { attribute: true }, orderBy: { attribute: { sortOrder: "asc" } } },
      reviews: { where: { status: "VISIBLE" }, orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true } } } },
    },
  });
  if (!p) return null;
  const related = await db.product.findMany({
    where: { status: "PUBLISHED", categoryId: p.categoryId, NOT: { id: p.id } },
    orderBy: [{ soldCount: "desc" }], take: 4, include: card,
  });
  return { product: p, related: related.map(toSummary) };
}

/** URLs for the sitemap. */
export async function sitemapEntries() {
  const [products, categories] = await Promise.all([
    db.product.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.category.findMany({ select: { slug: true } }),
  ]);
  return { products, categories };
}
