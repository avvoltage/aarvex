import { describe, expect, it } from "vitest";
import { addressSchema } from "@/modules/account/schemas";
import { reviewSchema, summarizeRatings } from "@/modules/reviews/schemas";

describe("reviewSchema", () => {
  const ok = { orderItemId: "oi1", rating: "4", title: "Great sound", body: "Bass is tight and the battery lasts." };
  it("accepts a valid review and reads the rating as a number", () => {
    expect(reviewSchema.parse(ok).rating).toBe(4);
  });
  it("rejects missing or out-of-range ratings", () => {
    for (const rating of ["", "0", "6", "2.5", "abc"]) expect(reviewSchema.safeParse({ ...ok, rating }).success).toBe(false);
  });
  it("rejects too-short or too-long text", () => {
    expect(reviewSchema.safeParse({ ...ok, title: "Hi" }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...ok, body: "Too short" }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...ok, body: "x".repeat(1001) }).success).toBe(false);
  });
  it("trims whitespace", () => {
    expect(reviewSchema.parse({ ...ok, title: "  Great sound  " }).title).toBe("Great sound");
  });
});

describe("summarizeRatings", () => {
  it("averages to two decimals", () => {
    expect(summarizeRatings([5, 4, 4])).toEqual({ average: 4.33, count: 3 });
    expect(summarizeRatings([5])).toEqual({ average: 5, count: 1 });
  });
  it("handles no reviews", () => {
    expect(summarizeRatings([])).toEqual({ average: 0, count: 0 });
  });
});

describe("addressSchema", () => {
  const ok = { label: "Home", fullName: "Rafi Ahmed", phone: "+880 1712-345678", district: "Dhaka", area: "Mirpur 10", line1: "House 12, Road 4" };
  it("accepts a valid address and normalizes the phone", () => {
    expect(addressSchema.parse(ok).phone).toBe("01712345678");
  });
  it("leaves optional fields undefined when empty", () => {
    const r = addressSchema.parse({ ...ok, postalCode: "", id: "" });
    expect(r.postalCode).toBeUndefined();
    expect(r.id).toBeUndefined();
  });
  it("rejects a bad phone and a too-short address", () => {
    expect(addressSchema.safeParse({ ...ok, phone: "123" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...ok, line1: "Road 4" }).success).toBe(false);
  });
});
