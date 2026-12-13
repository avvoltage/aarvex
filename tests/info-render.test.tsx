import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_DELIVERY } from "@/modules/shipping/format";

vi.mock("server-only", () => ({}));
vi.mock("@/modules/shipping/queries", () => ({
  getDeliveryInfo: async () => ({ inside: { fee: 70, minDays: 1, maxDays: 2, freeOver: 3500 }, outside: DEFAULT_DELIVERY.outside }),
}));

const render = async (load: () => Promise<{ default: () => unknown }>) => {
  const Page = (await load()).default as () => Promise<React.ReactElement> | React.ReactElement;
  return renderToStaticMarkup(await Page());
};

describe("information pages render with real content", () => {
  it("About mentions what the store sells and links to help", async () => {
    const html = await render(() => import("@/app/(store)/about/page"));
    expect(html).toContain("About AARVEX");
    expect(html).toContain("Cash on Delivery, or bKash, Nagad and Rocket");
    expect(html).toContain('href="/faq"');
  });

  it("Shipping shows the live delivery settings, not fixed numbers", async () => {
    const html = await render(() => import("@/app/(store)/shipping-policy/page"));
    expect(html).toContain("৳70");
    expect(html).toContain("৳3,500");
    expect(html).toContain("৳120");
    expect(html).not.toContain("৳60");
  });

  it("Returns states the return window and refund routes", async () => {
    const html = await render(() => import("@/app/(store)/return-policy/page"));
    expect(html).toContain("within 7 days of delivery");
    expect(html).toContain("Paid by bKash, Nagad or Rocket");
    expect(html).toContain("Paid by Cash on Delivery");
  });

  it("FAQ lists every group, uses live delivery numbers and emits valid structured data", async () => {
    const html = await render(() => import("@/app/(store)/faq/page"));
    for (const g of ["Orders", "Payments", "Delivery", "Warranty", "Returns", "Stock and compatibility"]) expect(html).toContain(g);
    expect(html).toContain("৳70");
    const ld = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
    expect(ld).toBeDefined();
    const data = JSON.parse(ld!.replace(/&quot;/g, '"').replace(/\\u003c/g, "<"));
    expect(data["@type"]).toBe("FAQPage");
    expect(data.mainEntity.length).toBeGreaterThan(15);
  });

  it("Contact page is honest when no details are set", async () => {
    const html = await render(() => import("@/app/(store)/contact/page"));
    expect(html).toContain("Contact us");
    expect(html).toContain("being set up");
  });
});
