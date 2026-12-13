import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopView } from "@/components/products/shop-view";
import { getCategory } from "@/modules/products/queries";
import { parseListParams, type RawParams } from "@/modules/products/schemas";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<RawParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  if (!category) return {};
  return {
    title: category.name,
    description: `Shop ${category.name.toLowerCase()} at AARVEX with warranty and delivery across Bangladesh.`,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const category = await getCategory((await params).slug);
  if (!category) notFound();
  return (
    <ShopView
      title={category.name}
      basePath={`/categories/${category.slug}`}
      params={parseListParams(await searchParams)}
      lockedCategory={category.slug}
    />
  );
}
