import { describe, expect, it } from "vitest";
import { ALL_PERMISSIONS, ROLES, hasPermission, permissionsForRoles } from "@/modules/auth/permissions";

describe("role permissions", () => {
  it("gives Super Admin every permission", () => {
    expect(permissionsForRoles(["super_admin"]).length).toBe(ALL_PERMISSIONS.length);
  });

  it("lets a Product Manager edit products but not update orders", () => {
    const granted = permissionsForRoles(["product_manager"]);
    expect(hasPermission(granted, "products:write")).toBe(true);
    expect(hasPermission(granted, "orders:update")).toBe(false);
  });

  it("keeps Support Staff read-only on orders", () => {
    const granted = permissionsForRoles(["support_staff"]);
    expect(hasPermission(granted, "orders:read")).toBe(true);
    expect(hasPermission(granted, "orders:update")).toBe(false);
    expect(hasPermission(granted, "reviews:moderate")).toBe(true);
  });

  it("limits money data to Super Admin and Finance Manager", () => {
    const withPayments = (Object.keys(ROLES) as (keyof typeof ROLES)[]).filter((k) =>
      hasPermission(permissionsForRoles([k]), "payments:read"),
    );
    expect(withPayments.sort()).toEqual(["finance_manager", "super_admin"]);
  });

  it("only lets Super Admin manage staff", () => {
    const staff = (Object.keys(ROLES) as (keyof typeof ROLES)[]).filter((k) =>
      hasPermission(permissionsForRoles([k]), "staff:manage"),
    );
    expect(staff).toEqual(["super_admin"]);
  });

  it("merges permissions when someone has two roles", () => {
    const granted = permissionsForRoles(["product_manager", "inventory_manager"]);
    expect(hasPermission(granted, "inventory:adjust")).toBe(true);
    expect(new Set(granted).size).toBe(granted.length);
  });
});
