import { describe, expect, it } from "vitest";
import { ORDER_STATUSES, allowedNext, canTransition, restocks } from "@/modules/orders/status";
import { inviteSchema, stockAdjustSchema } from "@/modules/admin/schemas";

describe("order status rules", () => {
  it("follows the normal path forward", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "PROCESSING")).toBe(true);
    expect(canTransition("PROCESSING", "SHIPPED")).toBe(true);
    expect(canTransition("SHIPPED", "DELIVERED")).toBe(true);
  });
  it("doesn't allow skipping steps or going backwards", () => {
    expect(canTransition("PENDING", "SHIPPED")).toBe(false);
    expect(canTransition("DELIVERED", "PROCESSING")).toBe(false);
    expect(canTransition("PENDING", "DELIVERED")).toBe(false);
  });
  it("only allows cancelling before an order ships", () => {
    expect(canTransition("PROCESSING", "CANCELLED")).toBe(true);
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
    expect(canTransition("DELIVERED", "CANCELLED")).toBe(false);
  });
  it("treats cancelled and returned as final", () => {
    expect(allowedNext("CANCELLED")).toEqual([]);
    expect(allowedNext("RETURNED")).toEqual([]);
  });
  it("puts stock back only for cancelled and returned orders", () => {
    expect(ORDER_STATUSES.filter(restocks)).toEqual(["CANCELLED", "RETURNED"]);
  });
});

describe("stock adjustment input", () => {
  const ok = { productId: "p1", delta: "-3", reason: "Damaged in storage" };
  it("accepts positive and negative whole numbers", () => {
    expect(stockAdjustSchema.parse(ok).delta).toBe(-3);
    expect(stockAdjustSchema.parse({ ...ok, delta: "25" }).delta).toBe(25);
  });
  it("rejects zero, decimals, huge changes and missing reasons", () => {
    expect(stockAdjustSchema.safeParse({ ...ok, delta: "0" }).success).toBe(false);
    expect(stockAdjustSchema.safeParse({ ...ok, delta: "1.5" }).success).toBe(false);
    expect(stockAdjustSchema.safeParse({ ...ok, delta: "5000" }).success).toBe(false);
    expect(stockAdjustSchema.safeParse({ ...ok, reason: " " }).success).toBe(false);
  });
});

describe("staff invitation input", () => {
  it("normalizes the email and accepts a staff role", () => {
    const r = inviteSchema.parse({ email: " Sabbir@Example.com ", role: "inventory_manager", name: "" });
    expect(r).toMatchObject({ email: "sabbir@example.com", role: "inventory_manager" });
    expect(r.name).toBeUndefined();
  });
  it("can't invite a Super Admin or an unknown role", () => {
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "super_admin" }).success).toBe(false);
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "owner" }).success).toBe(false);
  });
});
