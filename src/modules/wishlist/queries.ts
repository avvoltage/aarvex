import "server-only";
import { cache } from "react";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { ProductSummary } from "@/types/product";

/** Product ids on the signed-in customer's wishlist (empty when signed out). Cached per request. */
export const getWishlistIds = cache(async (): Promise<Set<string>> => {
  const session = await auth();
  if (!session?.user?.id) return new Set();
  const rows = await db.wishlistItem.findMany({ where: { userId: session.user.id }, select: { productId: true } });
  return new Set(rows.map((r) => r.productId));
});

/** Adds `wished: true/false` to each product so cards can show a filled heart. */
export async function markWished(products: ProductSummary[]): Promise<ProductSummary[]> {
  const ids = await getWishlistIds();
  return products.map((p) => ({ ...p, wished: ids.has(p.id) }));
}
