import { describe, expect, it } from "vitest";
import { calculateTotals, deliveryFeeMinor, validateCoupon, type CouponRule } from "@/modules/orders/pricing";
import { checkoutSchema, normalizePhone } from "@/modules/orders/schemas";
import { generateOrderNumber } from "@/modules/orders/order-number";
import { fromMinor, toMinor } from "@/lib/money";

const inside = { feeMinor: 6000, freeOverMinor: 300000 };
const outside = { feeMinor: 12000, freeOverMinor: null };
const pct = (over: Partial<CouponRule> = {}): CouponRule => ({ type: "PERCENT", value: 10, usedCount: 0, isActive: true, ...over });

describe("money", () => {
  it("converts without floating point drift", () => {
    expect(toMinor("4990.00")).toBe(499000);
    expect(toMinor(19.99)).toBe(1999);
    expect(fromMinor(1999)).toBe("19.99");
  });
});

describe("validateCoupon", () => {
  it("takes a percentage off, rounding down", () => {
    expect(validateCoupon(pct(), 199900)).toEqual({ ok: true, discountMinor: 19990 });
    expect(validateCoupon(pct({ value: 15 }), 99999)).toEqual({ ok: true, discountMinor: 14999 });
  });
  it("caps the discount and never exceeds the subtotal", () => {
    expect(validateCoupon(pct({ maxDiscountMinor: 5000 }), 100000)).toEqual({ ok: true, discountMinor: 5000 });
    expect(validateCoupon({ ...pct(), type: "FIXED", value: 900000 }, 100000)).toEqual({ ok: true, discountMinor: 100000 });
  });
  it("rejects inactive, expired, not-started, used-up and too-small-cart coupons", () => {
    const now = new Date("2026-12-10");
    expect(validateCoupon(pct({ isActive: false }), 1000, now).ok).toBe(false);
    expect(validateCoupon(pct({ expiresAt: new Date("2026-12-01") }), 1000, now).ok).toBe(false);
    expect(validateCoupon(pct({ startsAt: new Date("2026-12-20") }), 1000, now).ok).toBe(false);
    expect(validateCoupon(pct({ usageLimit: 5, usedCount: 5 }), 1000, now).ok).toBe(false);
    const r = validateCoupon(pct({ minSubtotalMinor: 500000 }), 100000, now);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("5,000");
  });
});

describe("delivery fee", () => {
  it("is free inside Dhaka at the threshold, charged below it", () => {
    expect(deliveryFeeMinor(inside, 300000)).toBe(0);
    expect(deliveryFeeMinor(inside, 299999)).toBe(6000);
  });
  it("is always charged when there is no free-delivery threshold", () => {
    expect(deliveryFeeMinor(outside, 9_000_000)).toBe(12000);
  });
});

describe("calculateTotals", () => {
  const lines = [{ unitPriceMinor: 499000, quantity: 1 }, { unitPriceMinor: 149000, quantity: 2 }];
  it("adds up lines, discount and delivery", () => {
    const t = calculateTotals({ lines, coupon: pct(), rule: outside });
    expect(t).toMatchObject({ subtotalMinor: 797000, discountMinor: 79700, shippingMinor: 12000, totalMinor: 729300 });
  });
  it("applies free delivery after the discount", () => {
    // 3,200 subtotal, 10% off -> 2,880 which is under the 3,000 threshold, so delivery is charged
    const t = calculateTotals({ lines: [{ unitPriceMinor: 320000, quantity: 1 }], coupon: pct(), rule: inside });
    expect(t.shippingMinor).toBe(6000);
  });
  it("reports a bad coupon but still prices the cart", () => {
    const t = calculateTotals({ lines, coupon: pct({ isActive: false }), rule: inside });
    expect(t.couponError).toBeDefined();
    expect(t.discountMinor).toBe(0);
  });
  it("charges no delivery for an empty cart", () => {
    expect(calculateTotals({ lines: [], rule: inside }).totalMinor).toBe(0);
  });
});

describe("checkout validation", () => {
  const valid = { customerName: "Rafi Ahmed", customerEmail: " Rafi@Example.com ", customerPhone: "+880 1712-345678", district: "Dhaka", area: "Mirpur 10", addressLine: "House 12, Road 4", zone: "INSIDE_DHAKA", paymentMethod: "CASH_ON_DELIVERY" };
  it("normalizes phone numbers", () => {
    expect(normalizePhone("01712345678")).toBe("01712345678");
    expect(normalizePhone("+8801712345678")).toBe("01712345678");
    expect(normalizePhone("0212345678")).toBeNull();
  });
  it("accepts a valid order and cleans the values", () => {
    const r = checkoutSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toMatchObject({ customerEmail: "rafi@example.com", customerPhone: "01712345678" });
  });
  it("needs a sender number and transaction ID for mobile payments", () => {
    expect(checkoutSchema.safeParse({ ...valid, paymentMethod: "BKASH" }).success).toBe(false);
    const r = checkoutSchema.safeParse({ ...valid, paymentMethod: "BKASH", senderNumber: "01812-345678", transactionId: " 8n7a-6d5ee4 " });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toMatchObject({ senderNumber: "01812345678", transactionId: "8N7A6D5EE4" });
  });
  it("ignores payment details for Cash on Delivery", () => {
    const r = checkoutSchema.parse({ ...valid, senderNumber: "01812345678", transactionId: "ABC123456" });
    expect(r.senderNumber).toBeUndefined();
    expect(r.transactionId).toBeUndefined();
  });
  it("rejects PayPal-style methods that don't exist here", () => {
    expect(checkoutSchema.safeParse({ ...valid, paymentMethod: "CARD" }).success).toBe(false);
  });
  it("rejects bad phone, email and zone", () => {
    const r = checkoutSchema.safeParse({ ...valid, customerPhone: "123", customerEmail: "nope", zone: "MARS" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.path[0])).toEqual(expect.arrayContaining(["customerPhone", "customerEmail", "zone"]));
  });
});

describe("generateOrderNumber", () => {
  it("looks like AX- plus eight digits", () => {
    for (let i = 0; i < 50; i++) expect(generateOrderNumber()).toMatch(/^AX-\d{8}$/);
  });
});
