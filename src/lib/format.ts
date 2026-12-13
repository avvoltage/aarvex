/** Formats a whole-taka amount, e.g. 4990 -> "৳4,990". */
export function formatPrice(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}

/** Discount percentage between a regular and a sale price (0 when there is no discount). */
export function discountPercent(price: number, regularPrice?: number | null): number {
  if (!regularPrice || regularPrice <= price) return 0;
  return Math.round((1 - price / regularPrice) * 100);
}
