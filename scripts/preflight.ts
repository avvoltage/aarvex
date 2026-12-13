import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { validateEnv } from "../src/lib/env";
import { DEMO_SKUS, evaluate, summarize } from "../src/lib/preflight";

// Run with `npm run preflight`. Checks your real settings and database and tells you what's left before launch.
async function main() {
  const env = process.env;
  const isProd = env.PREFLIGHT_STRICT === "1" || env.NODE_ENV === "production";
  // Outside production, the strict checks for secrets still run so you see problems early.
  const envProblems = validateEnv(env).filter((p) => isProd || !p.includes("https://"));

  let db: PrismaClient | null = null;
  let reachable = false, error: string | undefined;
  let counts: Parameters<typeof evaluate>[0]["counts"];
  let demoProductsPublished = 0, demoCouponActive = false;
  try {
    if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
    await db.$queryRaw`SELECT 1`;
    reachable = true;
    const [roles, categories, deliveryRules, activeSuperAdmins, publishedProducts, activePaymentAccounts, demo, coupon] = await Promise.all([
      db.role.count(), db.category.count(), db.deliveryRule.count(),
      db.admin.count({ where: { status: "ACTIVE", roles: { some: { role: { key: "super_admin" } } } } }),
      db.product.count({ where: { status: "PUBLISHED" } }), db.paymentAccount.count({ where: { isActive: true } }),
      db.product.count({ where: { status: "PUBLISHED", sku: { in: DEMO_SKUS } } }), db.coupon.count({ where: { code: "AARVEX10", isActive: true } }),
    ]);
    counts = { roles, categories, deliveryRules, activeSuperAdmins, publishedProducts, activePaymentAccounts };
    demoProductsPublished = demo; demoCouponActive = coupon > 0;
  } catch (e) {
    error = (e as Error).message.split("\n")[0].slice(0, 200).replace(/postgres(ql)?:\/\/[^\s]+/gi, "[database address]");
  }

  const items = evaluate({
    envProblems, siteUrl: env.NEXT_PUBLIC_SITE_URL, db: { reachable, error }, counts,
    flags: {
      emailConfigured: !!(env.EMAIL_PROVIDER && env.EMAIL_API_KEY && env.EMAIL_FROM),
      notifyEmails: (env.ORDER_NOTIFY_EMAIL ?? "").split(",").filter((s) => s.trim()).length,
      cloudinaryConfigured: !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
      contactDetails: !!(env.NEXT_PUBLIC_SUPPORT_PHONE || env.NEXT_PUBLIC_SUPPORT_EMAIL || env.NEXT_PUBLIC_STORE_ADDRESS),
      demoProductsPublished, demoCouponActive,
    },
  });

  const icon = { ok: "✔", warn: "!", fail: "✘" } as const;
  for (const i of items) console.log(`${icon[i.level]} ${i.title}${i.hint ? `\n    ${i.hint}` : ""}`);
  const { fails, warns } = summarize(items);
  console.log(`\n${fails} to fix, ${warns} to review.`);
  await db?.$disconnect();
  process.exit(fails ? 1 : 0);
}

main();
