import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import config from "../tailwind.config";

vi.mock("@/modules/cart/actions", () => ({ addToCartAction: vi.fn() }));
vi.mock("@/modules/wishlist/actions", () => ({ toggleWishlistAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => "/" }));

import { ProductArt } from "@/components/brand/product-art";
import { CategoryCards } from "@/components/home/category-cards";
import { HeroSlider } from "@/components/home/hero-slider";
import { ProductCard } from "@/components/products/product-card";
import type { ProductSummary } from "@/types/product";

// Contrast ratio between two colours, as defined by the WCAG accessibility guidelines.
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const c = (config.theme!.extend!.colors as Record<string, string | Record<string, string>>);
const accent = (c.accent as Record<string, string>);

describe("theme colours stay readable", () => {
  const bgs = [c.background, c.surface, c.card, c.elevated] as string[];
  it("keeps body text, muted text and accent text above the 4.5:1 minimum on every panel colour", () => {
    for (const bg of bgs) {
      expect(contrast(c.foreground as string, bg)).toBeGreaterThan(4.5);
      expect(contrast(c.muted as string, bg)).toBeGreaterThan(4.5);
      expect(contrast(accent.DEFAULT, bg)).toBeGreaterThan(4.5);
      expect(contrast(c.danger as string, bg)).toBeGreaterThan(4.5);
    }
  });
  it("keeps success green readable too", () => {
    for (const bg of bgs) expect(contrast(c.success as string, bg)).toBeGreaterThan(4.5);
  });
  it("keeps button text readable on the accent", () => {
    expect(contrast(accent.foreground, accent.DEFAULT)).toBeGreaterThan(4.5);
    expect(contrast(accent.foreground, accent.hover)).toBeGreaterThan(4.5);
  });
});

const p = (over: Partial<ProductSummary> = {}): ProductSummary => ({ id: "1", slug: "nova", name: "Nova X1 Wireless Headphones", brand: "Nova", category: "headphones", categoryName: "Headphones", price: 4990, regularPrice: 6490, rating: 4.5, inStock: true, ...over });

describe("ProductArt", () => {
  it("draws something for every category and for unknown ones", () => {
    for (const k of ["headphones", "earbuds", "keyboards", "mice", "speakers", "microphones", "smart-gadgets", "mousepads", "unknown"]) {
      expect(renderToStaticMarkup(<ProductArt kind={k} />)).toContain("<svg");
    }
  });
  it("gives each drawing its own gradient ids, so several can share a page", () => {
    const html = renderToStaticMarkup(<><ProductArt kind="mice" /><ProductArt kind="mice" /></>);
    const ids = [...html.matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("ProductCard", () => {
  it("shows the artwork, discount, struck old price and accent price when there is no photo", () => {
    const html = renderToStaticMarkup(<ProductCard product={p()} />);
    expect(html).toContain("<svg");
    expect(html).toContain("-23%");
    expect(html).toContain("<s");
    expect(html).toContain("৳4,990");
    expect(html).toContain('aria-label="Add to cart"');
  });
  it("uses the real photo when there is one", () => {
    expect(renderToStaticMarkup(<ProductCard product={p({ imageUrl: "https://res.cloudinary.com/x/a.jpg" })} />)).toContain("res.cloudinary.com");
  });
  it("disables adding an out-of-stock product", () => {
    expect(renderToStaticMarkup(<ProductCard product={p({ inStock: false })} />)).toMatch(/<button[^>]*disabled[^>]*aria-label="Add to cart"|aria-label="Add to cart"[^>]*disabled/);
  });
});

describe("HeroSlider", () => {
  it("shows the first product with its prices, counter and controls", () => {
    const html = renderToStaticMarkup(<HeroSlider slides={[p(), p({ id: "2", name: "K75 Keyboard", category: "keyboards" })]} />);
    expect(html).toContain("Nova X1 Wireless Headphones");
    expect(html).toContain("৳6,490");
    expect(html).toContain("01");
    expect(html).toContain("02");
    expect(html).toContain('aria-label="Next product"');
    expect(html.match(/<h1/g)).toHaveLength(1);
  });
  it("hides the arrows when there is only one product", () => {
    expect(renderToStaticMarkup(<HeroSlider slides={[p()]} />)).not.toContain("Next product");
  });
  it("shows a welcome message when there are no products yet", () => {
    const html = renderToStaticMarkup(<HeroSlider slides={[]} />);
    expect(html).toContain("Power your next");
    expect(html).toContain('href="/shop"');
  });
});

describe("CategoryCards", () => {
  const cats = [
    { slug: "headphones", name: "Headphones", count: 3, minPrice: 3290 }, { slug: "empty", name: "Empty", count: 0, minPrice: null },
    { slug: "mice", name: "Mice", count: 2, minPrice: 890 }, { slug: "keyboards", name: "Keyboards", count: 2, minPrice: 3490 },
    { slug: "earbuds", name: "Earbuds", count: 1, minPrice: 990 }, { slug: "speakers", name: "Speakers", count: 1, minPrice: 2290 },
  ];
  it("shows the first four categories that have products, with their starting prices", () => {
    const html = renderToStaticMarkup(<CategoryCards categories={cats} />);
    expect(html).toContain("Starting from");
    expect(html).toContain("৳3,290");
    expect(html).not.toContain("Empty");
    expect(html).not.toContain("Speakers");
    expect(html.match(/Browse/g)).toHaveLength(4);
  });
  it("shows nothing when no category has products", () => {
    expect(renderToStaticMarkup(<CategoryCards categories={[cats[1]]} />)).toBe("");
  });
});
