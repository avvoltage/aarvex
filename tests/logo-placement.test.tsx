import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/modules/cart/cart", () => ({ getCartCount: async () => 0 }));
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

const logoImg = (html: string) => (html.match(/<img[^>]*alt="AARVEX"[^>]*>/) ?? [])[0] ?? "";

describe("logo placement", () => {
  it("replaces the text name in the header, linking home", () => {
    const html = renderToStaticMarkup(<Header cartCount={0} />);
    const img = logoImg(html);
    expect(img).toContain("logo.png");
    expect(img).toContain('width="800"');
    expect(html).toContain('aria-label="AARVEX home"');
    expect(html).not.toContain("AARVE<span");
  });
  it("appears in the footer too", () => {
    expect(logoImg(renderToStaticMarkup(<Footer />))).toContain("logo.png");
  });
});
