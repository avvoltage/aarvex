import "server-only";
import type { db } from "@/lib/db";

type Tx = Pick<typeof db, "review" | "product">;

/** Recalculates a product's star average and review count from its visible reviews. Call inside the same transaction as the change. */
export async function recomputeProductRating(tx: Tx, productId: string) {
  const agg = await tx.review.aggregate({ where: { productId, status: "VISIBLE" }, _avg: { rating: true }, _count: true });
  await tx.product.update({ where: { id: productId }, data: { ratingAverage: (agg._avg.rating ?? 0).toFixed(2), ratingCount: agg._count } });
}
