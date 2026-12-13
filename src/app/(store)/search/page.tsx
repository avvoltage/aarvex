import { redirect } from "next/navigation";
import { parseListParams, type RawParams } from "@/modules/products/schemas";

// The header search box submits here; results are shown on the shop page.
export default async function SearchPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const { q } = parseListParams(await searchParams);
  redirect(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
}
