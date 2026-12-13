import { describe, expect, it } from "vitest";
import { normalizeAccountNumber, normalizeTrxId, sendAction } from "@/modules/payments/methods";
import { accountSchema, verifySchema } from "@/modules/payments/schemas";
import { ROLES, hasPermission, permissionsForRoles } from "@/modules/auth/permissions";

describe("normalizeTrxId", () => {
  it("uppercases and strips spaces and dashes", () => {
    expect(normalizeTrxId(" 8n7a-6d5ee4 ")).toBe("8N7A6D5EE4");
  });
  it("rejects values that can't be a transaction ID", () => {
    for (const bad of ["", "ABC", "has*symbol123", "x".repeat(21)]) expect(normalizeTrxId(bad)).toBeNull();
  });
});

describe("normalizeAccountNumber", () => {
  it("accepts bKash and Nagad mobile numbers in common formats", () => {
    expect(normalizeAccountNumber("BKASH", "+880 1712-345678")).toBe("01712345678");
    expect(normalizeAccountNumber("NAGAD", "01912345678")).toBe("01912345678");
    expect(normalizeAccountNumber("BKASH", "017123456789")).toBeNull();
  });
  it("accepts a 12-digit Rocket number", () => {
    expect(normalizeAccountNumber("ROCKET", "017123456781")).toBe("017123456781");
    expect(normalizeAccountNumber("ROCKET", "01712345678")).toBe("01712345678");
    expect(normalizeAccountNumber("ROCKET", "12345")).toBeNull();
  });
});

describe("sendAction", () => {
  it("names the right button in the customer's app", () => {
    expect(sendAction("PERSONAL")).toBe("Send Money");
    expect(sendAction("MERCHANT")).toBe("Payment");
  });
});

describe("accountSchema", () => {
  const ok = { method: "BKASH", number: "01712 345678", accountType: "PERSONAL", label: "", instructions: "" };
  it("normalizes the number and drops empty text", () => {
    const r = accountSchema.parse(ok);
    expect(r.number).toBe("01712345678");
    expect(r.label).toBeUndefined();
    expect(r.sortOrder).toBe(0);
  });
  it("rejects a bad number or an unknown method", () => {
    expect(accountSchema.safeParse({ ...ok, number: "123" }).success).toBe(false);
    expect(accountSchema.safeParse({ ...ok, method: "PAYPAL" }).success).toBe(false);
    expect(accountSchema.safeParse({ ...ok, method: "CASH_ON_DELIVERY" }).success).toBe(false);
  });
});

describe("verifySchema", () => {
  it("lets staff verify without a reason", () => {
    expect(verifySchema.safeParse({ paymentId: "p1", decision: "VERIFY" }).success).toBe(true);
  });
  it("requires a reason to reject or refund", () => {
    expect(verifySchema.safeParse({ paymentId: "p1", decision: "REJECT" }).success).toBe(false);
    expect(verifySchema.safeParse({ paymentId: "p1", decision: "REJECT", reason: "Amount doesn’t match" }).success).toBe(true);
    expect(verifySchema.safeParse({ paymentId: "p1", decision: "REFUND", reason: " " }).success).toBe(false);
  });
});

describe("who can handle payments", () => {
  const roles = Object.keys(ROLES) as (keyof typeof ROLES)[];
  const can = (p: Parameters<typeof hasPermission>[1]) => roles.filter((r) => hasPermission(permissionsForRoles([r]), p)).sort();
  it("lets only Super Admin and Finance Manager verify payments", () => {
    expect(can("payments:verify")).toEqual(["finance_manager", "super_admin"]);
  });
  it("lets only Super Admin change the numbers customers pay to", () => {
    expect(can("settings:manage")).toEqual(["super_admin"]);
  });
});
