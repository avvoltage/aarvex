/**
 * Best guess at the visitor's IP from proxy headers.
 *
 * On Vercel, x-forwarded-for is set by Vercel itself and can't be forged by the visitor, so it is trusted.
 * cf-connecting-ip is only trustworthy when Cloudflare's proxy (orange cloud) really sits in front of the site;
 * with "DNS only" a visitor could send any value, so it is ignored unless `trustCloudflare` is set.
 */
export function clientIp(h: { get(name: string): string | null }, opts: { trustCloudflare?: boolean } = {}): string {
  const raw = (opts.trustCloudflare ? h.get("cf-connecting-ip") : null) ?? h.get("x-vercel-forwarded-for")?.split(",")[0] ?? h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "";
  const ip = raw.trim();
  // Keep only characters an IP address can contain, so a forged header can't create odd database keys.
  return /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : "unknown";
}
