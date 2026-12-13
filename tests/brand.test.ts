import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderEmail } from "@/modules/email/render";

// PNG files store their width and height at bytes 16 to 24.
const size = (path: string) => { const b = readFileSync(path); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

describe("logo files", () => {
  it("are all present at the sizes the site expects", () => {
    expect(size("public/logo.png")).toEqual({ w: 800, h: 319 }); // matches src/components/layout/logo.tsx
    expect(size("public/logo-mark.png")).toEqual({ w: 320, h: 208 });
    expect(size("src/app/icon.png")).toEqual({ w: 512, h: 512 });
    expect(size("src/app/apple-icon.png")).toEqual({ w: 180, h: 180 });
    expect(size("public/og-default.png")).toEqual({ w: 1200, h: 630 });
    expect(size("public/logo-email.png").w).toBe(480);
  });
});

describe("logo in emails", () => {
  const c = { subject: "s", heading: "h", paragraphs: ["p"] };
  it("shows the logo image with the store name as its alt text", () => {
    const { html } = renderEmail(c, { name: "AARVEX", logoUrl: "https://aarvex.com/logo-email.png" });
    expect(html).toContain('<img src="https://aarvex.com/logo-email.png" alt="AARVEX"');
  });
  it("falls back to the store name as text when there is no logo address", () => {
    const { html } = renderEmail(c, { name: "AARVEX" });
    expect(html).not.toContain("<img");
    expect(html).toContain("AARVEX");
  });
  it("can't be tricked by a quote in the logo address", () => {
    expect(renderEmail(c, { name: "AARVEX", logoUrl: 'https://x/a.png" onerror="alert(1)' }).html).not.toContain('onerror="alert');
  });
});
