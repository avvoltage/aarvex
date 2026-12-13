import Link from "next/link";
import { db } from "@/lib/db";
import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/layout/logo";
import { requireAdmin } from "@/modules/auth/admin";
import { hasPermission, type PermissionKey } from "@/modules/auth/permissions";

export const dynamic = "force-dynamic";

const SECTIONS: { href: string; label: string; needs: PermissionKey }[] = [
  { href: "/admin", label: "Dashboard", needs: "dashboard:read" },
  { href: "/admin/orders", label: "Orders", needs: "orders:read" },
  { href: "/admin/products", label: "Products", needs: "products:read" },
  { href: "/admin/payments", label: "Payments", needs: "payments:read" },
  { href: "/admin/inventory", label: "Inventory", needs: "inventory:read" },
  { href: "/admin/reviews", label: "Reviews", needs: "reviews:moderate" },
  { href: "/admin/staff", label: "Staff and roles", needs: "staff:manage" },
  { href: "/admin/audit", label: "Audit log", needs: "audit:read" },
];

// Every page under /admin requires active staff. Each page also checks its own permission.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const pending = hasPermission(admin.permissions, "orders:read") ? await db.order.count({ where: { status: "PENDING" } }) : 0;
  const awaiting = hasPermission(admin.permissions, "payments:read") ? await db.payment.count({ where: { status: "PENDING", method: { not: "CASH_ON_DELIVERY" } } }) : 0;
  const items = SECTIONS.filter((s) => hasPermission(admin.permissions, s.needs)).map((s) => ({ href: s.href, label: s.label, badge: s.href === "/admin/orders" ? pending : s.href === "/admin/payments" ? awaiting : undefined }));

  return (
    <div className="grid min-h-screen lg:grid-cols-[230px_1fr]">
      <aside className="border-b border-border bg-surface p-4 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <Logo className="h-9" />
        <p className="mb-4 mt-0.5 text-xs text-muted">Admin panel · {admin.email}</p>
        <AdminNav items={items} />
        <Link href="/" className="mt-4 block text-sm text-muted hover:text-foreground">← View store</Link>
      </aside>
      <div className="min-w-0 p-5 lg:p-8">{children}</div>
    </div>
  );
}
