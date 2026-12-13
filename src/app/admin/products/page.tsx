import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/modules/auth/admin";
import { hasPermission } from "@/modules/auth/permissions";
import { setProductStatusAction } from "@/modules/admin/actions";
import { statusLabel } from "@/modules/orders/status";

export const metadata: Metadata = { title: "Products — Admin", robots: { index: false } };

export default async function AdminProducts() {
  const admin = await requireAdmin("products:read");
  const canWrite = hasPermission(admin.permissions, "products:write");
  const products = await db.product.findMany({
    orderBy: { createdAt: "desc" }, take: 200,
    include: { brand: { select: { name: true } }, category: { select: { name: true } }, inventory: { select: { available: true } } },
  });

  return (
    <div>
      <h1 className="mb-1 text-3xl font-extrabold">Products</h1>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">{products.length} products. Archive instead of deleting, so past orders stay accurate.</p>
        {canWrite && <Button asChild size="sm"><Link href="/admin/products/new">Add product</Link></Button>}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[720px] text-left text-[15px]">
          <thead className="text-[13px] text-muted"><tr>{["Product", "SKU", "Category", "Price", "Stock", "Status", ""].map((h) => <th key={h} className="border-b border-border px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3"><Link href={`/products/${p.slug}`} className="font-medium hover:text-accent">{p.name}</Link><span className="block text-[13px] text-muted">{p.brand.name}</span></td>
                <td className="px-4 py-3 text-muted">{p.sku}</td>
                <td className="px-4 py-3 text-muted">{p.category.name}</td>
                <td className="px-4 py-3">{formatPrice(Number(p.price))}</td>
                <td className="px-4 py-3">{p.inventory?.available ?? 0}</td>
                <td className="px-4 py-3"><span className={p.status === "PUBLISHED" ? "text-success" : "text-muted"}>{statusLabel(p.status)}</span></td>
                <td className="flex items-center justify-end gap-2 px-4 py-3">
                  {canWrite && <Link href={`/admin/products/${p.id}/edit`} className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:border-muted">Edit</Link>}
                  {canWrite && (
                    <form action={setProductStatusAction}>
                      <input type="hidden" name="productId" value={p.id} />
                      <input type="hidden" name="status" value={p.status === "PUBLISHED" ? "ARCHIVED" : "PUBLISHED"} />
                      <button className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:border-muted">{p.status === "PUBLISHED" ? "Archive" : "Publish"}</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
