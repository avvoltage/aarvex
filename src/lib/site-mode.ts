/**
 * True for a test site: a free *.vercel.app address, or when NEXT_PUBLIC_NOINDEX=1.
 * Test sites tell search engines to stay away, so the unfinished store never shows up in Google.
 */
export function isStaging(siteUrl: string | undefined, noindex?: string): boolean {
  if (noindex === "1") return true;
  try {
    return /\.vercel\.app$/i.test(new URL(siteUrl ?? "").hostname);
  } catch {
    return false;
  }
}

export const STAGING = isStaging(process.env.NEXT_PUBLIC_SITE_URL, process.env.NEXT_PUBLIC_NOINDEX);
