import { describe, expect, it } from "vitest";
import { buildCsp } from "@/lib/csp";
import { clientIp } from "@/lib/client-ip";
import { validateEnv } from "@/lib/env";
import { isSameOrigin } from "@/lib/origin";

const headers = (o: Record<string, string>) => ({ get: (n: string) => o[n.toLowerCase()] ?? null });

describe("buildCsp", () => {
  const csp = buildCsp("abc123");
  it("only runs scripts that carry this request's nonce", () => {
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
  });
  it("blocks framing, plugins and foreign base tags", () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
  });
  it("allows only the image host, uploads and Google sign-in it needs", () => {
    expect(csp).toContain("https://res.cloudinary.com");
    expect(csp).toContain("connect-src 'self' https://api.cloudinary.com");
    expect(csp).toContain("form-action 'self' https://accounts.google.com");
  });
  it("loosens only what development tooling needs", () => {
    const dev = buildCsp("n", true);
    expect(dev).toContain("'unsafe-eval'");
    expect(dev).not.toContain("upgrade-insecure-requests");
    expect(csp).toContain("upgrade-insecure-requests");
  });
});

describe("clientIp", () => {
  it("uses the first address of a forwarded list", () => {
    expect(clientIp(headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });
  it("prefers Vercel's own header and accepts IPv6", () => {
    expect(clientIp(headers({ "x-vercel-forwarded-for": "2001:db8::1", "x-forwarded-for": "1.2.3.4" }))).toBe("2001:db8::1");
  });
  it("ignores a Cloudflare header a visitor could have forged, unless Cloudflare is proxying", () => {
    const h = headers({ "cf-connecting-ip": "6.6.6.6", "x-forwarded-for": "203.0.113.7" });
    expect(clientIp(h)).toBe("203.0.113.7");
    expect(clientIp(h, { trustCloudflare: true })).toBe("6.6.6.6");
  });
  it("won't turn a forged header into a database key", () => {
    expect(clientIp(headers({ "x-forwarded-for": "1.2.3.4'; DROP TABLE" }))).toBe("unknown");
    expect(clientIp(headers({}))).toBe("unknown");
  });
});

describe("isSameOrigin", () => {
  it("accepts the site's own origin", () => {
    expect(isSameOrigin("https://aarvex.com", "aarvex.com")).toBe(true);
    expect(isSameOrigin("http://localhost:3000", "localhost:3000")).toBe(true);
  });
  it("rejects other sites, missing headers and junk", () => {
    expect(isSameOrigin("https://evil.example", "aarvex.com")).toBe(false);
    expect(isSameOrigin("https://aarvex.com.evil.example", "aarvex.com")).toBe(false);
    expect(isSameOrigin(null, "aarvex.com")).toBe(false);
    expect(isSameOrigin("not a url", "aarvex.com")).toBe(false);
  });
});

describe("validateEnv", () => {
  const good = { DATABASE_URL: "postgresql://x", AUTH_SECRET: "x".repeat(32), AUTH_GOOGLE_ID: "id", AUTH_GOOGLE_SECRET: "s", NEXT_PUBLIC_SITE_URL: "https://aarvex.com" };
  it("passes a complete setup, with or without image uploads", () => {
    expect(validateEnv(good)).toEqual([]);
    expect(validateEnv({ ...good, CLOUDINARY_CLOUD_NAME: "a", CLOUDINARY_API_KEY: "b", CLOUDINARY_API_SECRET: "c" })).toEqual([]);
  });
  it("lists every missing setting", () => {
    expect(validateEnv({}).length).toBe(5);
  });
  it("rejects a weak secret, a non-https site and half-set Cloudinary keys", () => {
    expect(validateEnv({ ...good, AUTH_SECRET: "short" })[0]).toContain("too short");
    expect(validateEnv({ ...good, NEXT_PUBLIC_SITE_URL: "http://aarvex.com" })[0]).toContain("https://");
    expect(validateEnv({ ...good, CLOUDINARY_API_KEY: "b" })[0]).toContain("CLOUDINARY");
  });
});
