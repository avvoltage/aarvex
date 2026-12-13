import { describe, expect, it } from "vitest";
import { STORE } from "@/constants/store-info";
import { buildFaq } from "@/content/faq";
import { DEFAULT_DELIVERY, daysText, feeText } from "@/modules/shipping/format";
import { buildQuery, parseListParams } from "@/modules/products/schemas";

describe("delivery wording", () => {
  it("describes free-delivery thresholds only where one exists", () => {
    expect(feeText(DEFAULT_DELIVERY.inside)).toBe("৳60, or free on orders of ৳3,000 or more");
    expect(feeText(DEFAULT_DELIVERY.outside)).toBe("৳120");
  });
  it("words day ranges and single days", () => {
    expect(daysText({ fee: 0, freeOver: null, minDays: 1, maxDays: 2 })).toBe("1–2 days");
    expect(daysText({ fee: 0, freeOver: null, minDays: 1, maxDays: 1 })).toBe("1 day");
    expect(daysText({ fee: 0, freeOver: null, minDays: 3, maxDays: 3 })).toBe("3 days");
  });
});

describe("FAQ", () => {
  const groups = buildFaq(DEFAULT_DELIVERY);
  const all = groups.flatMap((g) => g.items);
  it("covers the topics in the project spec", () => {
    const titles = groups.map((g) => g.title.toLowerCase()).join(" ");
    for (const topic of ["orders", "payments", "delivery", "warranty", "returns", "stock", "compatibility"]) expect(titles).toContain(topic);
  });
  it("takes delivery numbers from the live settings, not fixed text", () => {
    const custom = buildFaq({ inside: { fee: 80, minDays: 2, maxDays: 3, freeOver: null }, outside: { fee: 150, minDays: 4, maxDays: 6, freeOver: null } });
    const answer = custom.flatMap((g) => g.items).find((i) => i.q.startsWith("How much is delivery"))!.a;
    expect(answer).toContain("৳80");
    expect(answer).toContain("2–3 days");
    expect(answer).toContain("৳150");
  });
  it("uses the configured return window and refund time", () => {
    const text = all.map((i) => i.a).join(" ");
    expect(text).toContain(`${STORE.returnWindowDays} days`);
    expect(text).toContain(STORE.refundTime);
  });
  it("has no empty questions or answers and no duplicate questions", () => {
    expect(all.every((i) => i.q.trim() && i.a.trim())).toBe(true);
    expect(new Set(all.map((i) => i.q)).size).toBe(all.length);
  });
});

describe("deals filter", () => {
  it("reads the sale flag from the URL and keeps it in links", () => {
    const p = parseListParams({ sale: "1", sort: "price_asc" });
    expect(p.onSale).toBe(true);
    expect(buildQuery(p)).toContain("sale=1");
    expect(parseListParams({}).onSale).toBe(false);
  });
});
