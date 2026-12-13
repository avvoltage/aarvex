import type { Metadata } from "next";
import { ShopView } from "@/components/products/shop-view";
import { parseListParams, type RawParams } from "@/modules/products/schemas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Deals",
  description: "Discounted headphones, keyboards, mice and other gadgets at AARVEX.",
  alternates: { canonical: "/deals" },
};

export default async function DealsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  return <ShopView title="Deals" intro="Products with a price cut right now." basePath="/deals" params={parseListParams(await searchParams)} onSale />;
}
