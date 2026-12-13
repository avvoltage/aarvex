import type { Metadata } from "next";
import { ShopView } from "@/components/products/shop-view";
import { parseListParams, type RawParams } from "@/modules/products/schemas";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<RawParams> }): Promise<Metadata> {
  const p = parseListParams(await searchParams);
  return {
    title: p.q ? `Search: ${p.q}` : "Shop gadgets",
    description: "Headphones, keyboards, mice, speakers and smart gadgets with delivery across Bangladesh.",
    alternates: { canonical: "/shop" },
    // Filtered and searched views shouldn't compete with the main shop page in search results.
    robots: p.q || p.categories.length || p.brands.length ? { index: false, follow: true } : undefined,
  };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = parseListParams(await searchParams);
  return <ShopView title={params.q ? `Results for “${params.q}”` : "Shop"} basePath="/shop" params={params} />;
}
