// Single source of truth for staff permissions. The seed script writes these to the database,
// and server code checks them with hasPermission() before every admin action.

export const PERMISSIONS = {
  "dashboard:read": "View dashboard statistics",
  "products:read": "View products",
  "products:write": "Create, edit, publish and archive products",
  "categories:write": "Manage categories and category attributes",
  "brands:write": "Manage brands",
  "inventory:read": "View stock levels",
  "inventory:adjust": "Adjust stock and view stock movements",
  "orders:read": "View orders and customer order details",
  "orders:update": "Confirm, process and update orders and delivery",
  "customers:read": "View customers",
  "payments:read": "View payments and transactions",
  "payments:verify": "Verify or reject customer payments and mark refunds",
  "reports:read": "View financial and sales reports",
  "shipments:manage": "Create and update shipments",
  "coupons:manage": "Manage coupons",
  "reviews:moderate": "Hide or restore reviews",
  "banners:manage": "Manage banners and website content",
  "settings:manage": "Manage store settings",
  "staff:manage": "Invite staff and manage roles and permissions",
  "audit:read": "View the audit log",
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as PermissionKey[];

export interface RoleDefinition {
  name: string;
  description: string;
  permissions: readonly PermissionKey[];
}

export const ROLES = {
  super_admin: {
    name: "Super Admin",
    description: "Full access to every feature, setting and staff account.",
    permissions: ALL_PERMISSIONS,
  },
  product_manager: {
    name: "Product Manager",
    description: "Manages products, brands and categories.",
    permissions: ["dashboard:read", "products:read", "products:write", "categories:write", "brands:write"],
  },
  order_manager: {
    name: "Order Manager",
    description: "Manages orders, shipments and delivery information.",
    permissions: ["dashboard:read", "orders:read", "orders:update", "shipments:manage", "customers:read"],
  },
  inventory_manager: {
    name: "Inventory Manager",
    description: "Manages stock, adjustments and low-stock alerts.",
    permissions: ["dashboard:read", "products:read", "inventory:read", "inventory:adjust"],
  },
  finance_manager: {
    name: "Finance Manager",
    description: "Views payments, transactions and financial reports.",
    permissions: ["dashboard:read", "payments:read", "payments:verify", "reports:read", "orders:read"],
  },
  support_staff: {
    name: "Support Staff",
    description: "Helps customers with orders and reviews, with limited access.",
    permissions: ["orders:read", "customers:read", "reviews:moderate"],
  },
} as const satisfies Record<string, RoleDefinition>;

export type RoleKey = keyof typeof ROLES;

/** True when `granted` includes `required`. Always call this on the server, never only in the browser. */
export function hasPermission(granted: readonly string[], required: PermissionKey): boolean {
  return granted.includes(required);
}

/** All permission keys granted by a set of roles, without duplicates. */
export function permissionsForRoles(roleKeys: readonly RoleKey[]): PermissionKey[] {
  return [...new Set(roleKeys.flatMap((k) => ROLES[k].permissions))];
}
