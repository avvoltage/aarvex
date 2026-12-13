import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/modules/products/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { products, categories } = await sitemapEntries();
  return [
    { url: base },
    { url: `${base}/shop` },
    { url: `${base}/categories` },
    { url: `${base}/deals` },
    ...["about", "faq", "contact", "shipping-policy", "return-policy"].map((p) => ({ url: `${base}/${p}` })),
    ...categories.map((c) => ({ url: `${base}/categories/${c.slug}` })),
    ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
