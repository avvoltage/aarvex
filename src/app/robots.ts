import type { MetadataRoute } from "next";
import { STAGING } from "@/lib/site-mode";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  if (STAGING) return { rules: { userAgent: "*", disallow: "/" } }; // test site: keep out of search results
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/account", "/sign-in", "/cart", "/checkout"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
