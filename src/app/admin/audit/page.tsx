import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireAdmin } from "@/modules/auth/admin";

export const metadata: Metadata = { title: "Audit log — Admin", robots: { index: false } };

export default async function AdminAudit() {
  await requireAdmin("audit:read");
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { admin: { select: { email: true } } } });

  return (
    <div>
      <h1 className="mb-1 text-3xl font-extrabold">Audit log</h1>
      <p className="mb-5 text-muted">The last 100 important actions. Entries can’t be edited from the admin panel.</p>
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[640px] text-left text-[15px]">
          <thead className="text-[13px] text-muted"><tr>{["When", "Who", "Action", "Record", "Details"].map((h) => <th key={h} className="border-b border-border px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-border last:border-0 align-top">
                <td className="whitespace-nowrap px-4 py-3 text-muted">{l.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td className="px-4 py-3">{l.admin?.email ?? "—"}</td>
                <td className="px-4 py-3 font-medium">{l.action}</td>
                <td className="px-4 py-3 text-muted">{l.entityType}</td>
                <td className="px-4 py-3 text-[13px] text-muted">{l.metadata ? JSON.stringify(l.metadata) : ""}</td>
              </tr>
            ))}
            {!logs.length && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">Nothing recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
