// Pure pricing rules. The server runs these again at checkout; nothing from the browser is trusted.

export interface CouponRule {
  type: "PERCENT" | "FIXED";
  /** Percent (e.g. 10) for PERCENT, minor units for FIXED. */
  value: number;
  minSubtotalMinor?: number | null;
  maxDiscountMinor?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  startsAt?: Date | null;
  expiresAt?: Date | null;
  isActive: boolean;
}

export type CouponResult = { ok: true; discountMinor: number } | { ok: false; reason: string };

export function validateCoupon(c: CouponRule, subtotalMinor: number, now = new Date()): CouponResult {
  if (!c.isActive) return { ok: false, reason: "This coupon isn’t active." };
  if (c.startsAt && c.startsAt > now) return { ok: false, reason: "This coupon isn’t valid yet." };
  if (c.expiresAt && c.expiresAt < now) return { ok: false, reason: "This coupon has expired." };
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return { ok: false, reason: "This coupon has been fully used." };
  if (c.minSubtotalMinor != null && subtotalMinor < c.minSubtotalMinor) {
    return { ok: false, reason: `Spend at least ৳${Math.ceil(c.minSubtotalMinor / 100).toLocaleString("en-US")} to use this coupon.` };
  }
  let d = c.type === "PERCENT" ? Math.floor((subtotalMinor * c.value) / 100) : c.value;
  if (c.maxDiscountMinor != null) d = Math.min(d, c.maxDiscountMinor);
  return { ok: true, discountMinor: Math.max(0, Math.min(d, subtotalMinor)) };
}

export interface DeliveryRuleMinor {
  feeMinor: number;
  freeOverMinor?: number | null;
}

export function deliveryFeeMinor(rule: DeliveryRuleMinor, netMinor: number): number {
  return rule.freeOverMinor != null && netMinor >= rule.freeOverMinor ? 0 : rule.feeMinor;
}

export interface Totals {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
  couponError?: string;
}

export function calculateTotals(input: {
  lines: { unitPriceMinor: number; quantity: number }[];
  coupon?: CouponRule | null;
  rule: DeliveryRuleMinor;
  now?: Date;
}): Totals {
  const subtotalMinor = input.lines.reduce((a, l) => a + l.unitPriceMinor * l.quantity, 0);
  let discountMinor = 0;
  let couponError: string | undefined;
  if (input.coupon) {
    const r = validateCoupon(input.coupon, subtotalMinor, input.now);
    if (r.ok) discountMinor = r.discountMinor;
    else couponError = r.reason;
  }
  const net = subtotalMinor - discountMinor;
  const shippingMinor = input.lines.length ? deliveryFeeMinor(input.rule, net) : 0;
  return { subtotalMinor, discountMinor, shippingMinor, totalMinor: net + shippingMinor, couponError };
}
