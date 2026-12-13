import { describe, expect, it } from "vitest";
import { evaluate, summarize, type PreflightInput } from "@/lib/preflight";
import { isStaging } from "@/lib/site-mode";

const ready: PreflightInput = {
  envProblems: [], siteUrl: "https://aarvex.com", db: { reachable: true },
  counts: { roles: 6, categories: 7, deliveryRules: 2, activeSuperAdmins: 1, publishedProducts: 20, activePaymentAccounts: 2 },
  flags: { emailConfigured: true, notifyEmails: 1, cloudinaryConfigured: true, contactDetails: true, demoProductsPublished: 0, demoCouponActive: false },
};
const levels = (i: PreflightInput) => evaluate(i).map((x) => x.level);

describe("evaluate", () => {
  it("passes a fully prepared store", () => {
    expect(summarize(evaluate(ready))).toEqual({ fails: 0, warns: 0 });
  });
  it("stops at an unreachable database and hides the connection string", () => {
    const items = evaluate({ ...ready, db: { reachable: false, error: "boom" }, counts: undefined });
    expect(items.at(-1)).toMatchObject({ level: "fail", title: "Can't reach the database" });
  });
  it("tells you to migrate and seed when the database is empty", () => {
    const items = evaluate({ ...ready, counts: { ...ready.counts!, roles: 0 } });
    expect(items.at(-1)?.hint).toContain("db:seed");
  });
  it("fails when there is no Super Admin or no delivery charges", () => {
    expect(summarize(evaluate({ ...ready, counts: { ...ready.counts!, activeSuperAdmins: 0 } })).fails).toBe(1);
    expect(summarize(evaluate({ ...ready, counts: { ...ready.counts!, deliveryRules: 1 } })).fails).toBe(1);
  });
  it("only warns about optional things", () => {
    const r = summarize(evaluate({ ...ready, counts: { ...ready.counts!, publishedProducts: 0, activePaymentAccounts: 0 }, flags: { ...ready.flags, emailConfigured: false, notifyEmails: 0, cloudinaryConfigured: false, contactDetails: false } }));
    expect(r).toEqual({ fails: 0, warns: 6 });
  });
  it("treats a free vercel.app address as a warning (testing), not a failure", () => {
    const items = evaluate({ ...ready, siteUrl: "https://aarvex.vercel.app" });
    const site = items.find((x) => x.title.includes("free test address"))!;
    expect(site.level).toBe("warn");
    expect(site.hint).toContain("non-commercial");
  });
  it("makes leftover demo data a failure on a real domain but only a warning while testing", () => {
    const demo = { ...ready.flags, demoProductsPublished: 12, demoCouponActive: true };
    expect(summarize(evaluate({ ...ready, flags: demo })).fails).toBe(2);
    expect(summarize(evaluate({ ...ready, siteUrl: "https://aarvex.vercel.app", flags: demo })).fails).toBe(0);
  });
  it("reports invalid settings", () => {
    expect(levels({ ...ready, envProblems: ["AUTH_SECRET is not set."] })[0]).toBe("fail");
  });
});

describe("isStaging", () => {
  it("recognises free Vercel addresses and the manual switch", () => {
    expect(isStaging("https://aarvex.vercel.app")).toBe(true);
    expect(isStaging("https://aarvex-git-main-me.vercel.app")).toBe(true);
    expect(isStaging("https://aarvex.com", "1")).toBe(true);
  });
  it("leaves a real domain indexable", () => {
    expect(isStaging("https://aarvex.com")).toBe(false);
    expect(isStaging("https://notvercel.app.example.com")).toBe(false);
    expect(isStaging(undefined)).toBe(false);
  });
});
