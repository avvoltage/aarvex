import { describe, expect, it } from "vitest";
import { discountPercent, formatPrice } from "@/lib/format";

describe("formatPrice", () => {
  it("adds the taka sign and thousands separators", () => {
    expect(formatPrice(4990)).toBe("৳4,990");
    expect(formatPrice(890)).toBe("৳890");
  });
});

describe("discountPercent", () => {
  it("rounds to a whole percent", () => {
    expect(discountPercent(4990, 6490)).toBe(23);
  });
  it("returns 0 when there is no discount", () => {
    expect(discountPercent(890)).toBe(0);
    expect(discountPercent(1000, 900)).toBe(0);
  });
});
