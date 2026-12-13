// Launch checks. `evaluate` is pure so it can be tested; scripts/preflight.ts gathers the facts from your real setup.

export interface PreflightInput {
  envProblems: string[];
  siteUrl?: string;
  db: { reachable: boolean; error?: string };
  counts?: { roles: number; categories: number; deliveryRules: number; activeSuperAdmins: number; publishedProducts: number; activePaymentAccounts: number };
  flags: { emailConfigured: boolean; notifyEmails: number; cloudinaryConfigured: boolean; contactDetails: boolean; demoProductsPublished: number; demoCouponActive: boolean };
}

export type Level = "ok" | "warn" | "fail";
export interface Item { level: Level; title: string; hint?: string }

export const DEMO_SKUS = ["NV-X1-BLK", "KY-K75", "ZN-VL-01", "PL-T30", "BL-MN", "VX-USB1", "OB-F2", "ZN-EW-02", "KY-K61", "NV-G1", "PL-LT1", "BL-D2"];

export function evaluate(i: PreflightInput): Item[] {
  const out: Item[] = [];
  const add = (level: Level, title: string, hint?: string) => out.push({ level, title, hint });
  const host = (() => { try { return new URL(i.siteUrl ?? "").hostname; } catch { return ""; } })();
  const test = !host || host === "localhost" || host.endsWith(".vercel.app");

  i.envProblems.length ? add("fail", "Settings are missing or invalid", i.envProblems.join(" ")) : add("ok", "Required settings are present");

  if (!host) add("fail", "NEXT_PUBLIC_SITE_URL is not a valid address");
  else if (host === "localhost") add("warn", "The site address points to your own computer", "Fine for development. Set NEXT_PUBLIC_SITE_URL to your real address when you deploy.");
  else if (host.endsWith(".vercel.app")) add("warn", "You are on a free test address (*.vercel.app)", "Good for testing. Vercel's free plan is for non-commercial use, so move to a paid plan and your own domain before taking real orders.");
  else add("ok", `Site address is ${host}`);

  if (!i.db.reachable) { add("fail", "Can't reach the database", i.db.error ?? "Check DATABASE_URL."); return out; }
  add("ok", "Database is reachable");

  const c = i.counts;
  if (!c || c.roles === 0) { add("fail", "Database is empty", "Run the migrations, then `npm run db:seed`."); return out; }
  c.roles >= 6 ? add("ok", "Staff roles are set up") : add("fail", "Staff roles are incomplete", "Run `npm run db:seed`.");
  c.categories > 0 ? add("ok", `${c.categories} categories`) : add("fail", "No categories", "Run `npm run db:seed`.");
  c.deliveryRules === 2 ? add("ok", "Delivery charges are set for inside and outside Dhaka") : add("fail", "Delivery charges are missing", "Run `npm run db:seed`, then adjust them if needed.");
  c.activeSuperAdmins > 0 ? add("ok", "A Super Admin exists") : add("fail", "No active Super Admin", "Set SEED_ADMIN_EMAIL, run `npm run db:seed`, then sign in once with that Google account.");
  c.publishedProducts > 0 ? add("ok", `${c.publishedProducts} published products`) : add("warn", "No published products yet", "Add products in the admin panel.");
  c.activePaymentAccounts > 0 ? add("ok", "bKash/Nagad/Rocket numbers are added") : add("warn", "No payment numbers added", "Customers can only choose Cash on Delivery. Add numbers under Admin, Payments.");

  i.flags.emailConfigured ? add("ok", "Order emails are set up") : add("warn", "Order emails are not set up", "Customers won't get confirmations. Set EMAIL_PROVIDER, EMAIL_API_KEY and EMAIL_FROM.");
  i.flags.notifyEmails > 0 ? add("ok", "New-order alerts go to staff") : add("warn", "No staff alert address", "Set ORDER_NOTIFY_EMAIL so you hear about new orders and payments to verify.");
  i.flags.cloudinaryConfigured ? add("ok", "Image uploads are set up") : add("warn", "Image uploads are not set up", "Set the three CLOUDINARY_* values to add product photos.");
  i.flags.contactDetails ? add("ok", "Contact details are set") : add("warn", "No contact details", "Set NEXT_PUBLIC_SUPPORT_PHONE or _EMAIL so the Contact page isn't empty.");

  if (i.flags.demoProductsPublished > 0) add(test ? "warn" : "fail", `${i.flags.demoProductsPublished} demo products are still published`, "Archive or delete the sample products before real customers arrive.");
  if (i.flags.demoCouponActive) add(test ? "warn" : "fail", "The test coupon AARVEX10 is still active", "Disable it before launch unless you want to offer 10% off.");
  return out;
}

export const summarize = (items: Item[]) => ({ fails: items.filter((x) => x.level === "fail").length, warns: items.filter((x) => x.level === "warn").length });
