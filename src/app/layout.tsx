import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import "./globals.css";
import { SITE } from "@/constants/site";
import { STAGING } from "@/lib/site-mode";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${SITE.name} — Premium Gadgets & Tech Accessories`, template: `%s — ${SITE.name}` },
  description: SITE.description,
  openGraph: { siteName: SITE.name, type: "website", locale: "en_BD", images: [{ url: "/og-default.png", width: 1200, height: 630, alt: "AARVEX gadgets" }] },
  twitter: { card: "summary_large_image" },
  ...(STAGING && { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = { themeColor: "#13141C", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
