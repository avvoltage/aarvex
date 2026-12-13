import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/client-ip";

/** How many tries are allowed per window. Tuned so real shoppers never notice, but guessing and scripts are slowed down. */
export const LIMITS = {
  checkout: { max: 10, windowSec: 3600 },
  coupon: { max: 15, windowSec: 600 },
  cart: { max: 150, windowSec: 600 },
  payment: { max: 10, windowSec: 3600 },
  review: { max: 10, windowSec: 3600 },
  address: { max: 30, windowSec: 3600 },
  upload: { max: 60, windowSec: 3600 },
} as const;

export type LimitName = keyof typeof LIMITS;

/**
 * Counts one attempt and returns an error message when the limit is passed (null means go ahead).
 * `who` is a user id for signed-in actions; otherwise the visitor's IP is used.
 * If the counter itself fails, the request is allowed: a database hiccup shouldn't stop customers buying.
 */
export async function rateLimited(name: LimitName, who?: string): Promise<string | null> {
  const { max, windowSec } = LIMITS[name];
  const id = who ?? clientIp(await headers(), { trustCloudflare: process.env.TRUST_CLOUDFLARE_IP === "1" });
  const key = `${name}:${id}`;
  try {
    const rows = await db.$queryRaw<{ count: number; retry: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, now() + make_interval(secs => ${windowSec}))
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" <= now() THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" <= now() THEN now() + make_interval(secs => ${windowSec}) ELSE "RateLimit"."resetAt" END
      RETURNING "count", GREATEST(1, EXTRACT(EPOCH FROM ("resetAt" - now()))::int) AS retry`;
    if (Math.random() < 0.01) void db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 3600_000) } } }).catch(() => {});
    const row = rows[0];
    if (row && row.count > max) return `Too many attempts. Please try again in ${Math.ceil(row.retry / 60)} minute${row.retry > 90 ? "s" : ""}.`;
    return null;
  } catch (e) {
    console.error("rate limit check failed", e);
    return null;
  }
}
