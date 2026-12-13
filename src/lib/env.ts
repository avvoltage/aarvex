/** Problems with the server's settings, as readable messages. An empty list means it is safe to start. */
export function validateEnv(env: Record<string, string | undefined>): string[] {
  const problems: string[] = [];
  const need = (k: string) => { if (!env[k]?.trim()) problems.push(`${k} is not set.`); };
  ["DATABASE_URL", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET", "NEXT_PUBLIC_SITE_URL"].forEach(need);

  if (!env.AUTH_SECRET?.trim()) problems.push("AUTH_SECRET is not set (create one with: npx auth secret).");
  else if (env.AUTH_SECRET.length < 32) problems.push("AUTH_SECRET is too short. Use at least 32 random characters.");

  const site = env.NEXT_PUBLIC_SITE_URL;
  if (site && !/^https:\/\//.test(site)) problems.push("NEXT_PUBLIC_SITE_URL must start with https:// in production.");

  const cloud = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"].filter((k) => env[k]?.trim());
  if (cloud.length && cloud.length < 3) problems.push("Set all three CLOUDINARY_* values, or none of them.");

  const mail = ["EMAIL_PROVIDER", "EMAIL_API_KEY", "EMAIL_FROM"].filter((k) => env[k]?.trim());
  if (mail.length && mail.length < 3) problems.push("Set all three EMAIL_* values (EMAIL_PROVIDER, EMAIL_API_KEY, EMAIL_FROM), or none of them.");
  if (mail.length === 3) {
    if (!["resend", "brevo"].includes((env.EMAIL_PROVIDER as string).trim().toLowerCase())) problems.push("EMAIL_PROVIDER must be resend or brevo.");
    if (!/^(?:"?[^"<]*"?\s*<)?[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+>?$/.test((env.EMAIL_FROM as string).trim())) problems.push("EMAIL_FROM must look like: AARVEX <orders@yourdomain.com>");
  }
  return problems;
}
