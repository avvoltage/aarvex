import type { Metadata } from "next";
import { ActionForm, adminInput } from "@/components/admin/action-form";
import { db } from "@/lib/db";
import { requireAdmin } from "@/modules/auth/admin";
import { ROLES, type RoleKey } from "@/modules/auth/permissions";
import { inviteStaffAction, setStaffStatusAction } from "@/modules/admin/actions";
import { statusLabel } from "@/modules/orders/status";

export const metadata: Metadata = { title: "Staff — Admin", robots: { index: false } };

export default async function AdminStaff() {
  const me = await requireAdmin("staff:manage");
  const staff = await db.admin.findMany({ orderBy: { createdAt: "asc" }, include: { roles: { include: { role: true } } } });

  return (
    <div className="max-w-3xl">
      <h1 className="mb-5 text-3xl font-extrabold">Staff and roles</h1>

      <section className="mb-6 rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-lg font-bold">Invite someone</h2>
        <ActionForm action={inviteStaffAction} submit="Create invitation">
          <input name="email" type="email" placeholder="Google email address" aria-label="Email" className={`${adminInput} min-w-[220px] flex-1`} />
          <input name="name" placeholder="Name (optional)" aria-label="Name" className={`${adminInput} w-44`} />
          <select name="role" aria-label="Role" className={adminInput} defaultValue="">
            <option value="" disabled>Choose role</option>
            {(Object.keys(ROLES) as RoleKey[]).filter((k) => k !== "super_admin").map((k) => <option key={k} value={k}>{ROLES[k].name}</option>)}
          </select>
        </ActionForm>
        <p className="mt-1 text-[13px] text-muted">An invitation email is sent if email is set up; otherwise tell them to sign in with that Google account within 7 days. Extra Super Admins are added by hand in the database.</p>
      </section>

      <div className="grid gap-3">
        {staff.map((s) => {
          const self = s.id === me.adminId;
          return (
            <section key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
              <div>
                <p className="font-semibold">{s.name ?? s.email}{self && <span className="ml-2 text-xs text-muted">(you)</span>}</p>
                <p className="text-[13px] text-muted">{s.email} · {s.roles.map((r) => ROLES[r.role.key as RoleKey]?.name ?? r.role.name).join(", ") || "No role"}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-elevated text-muted"}`}>{statusLabel(s.status)}</span>
                {!self && (
                  <form action={setStaffStatusAction}>
                    <input type="hidden" name="adminId" value={s.id} />
                    <input type="hidden" name="status" value={s.status === "DISABLED" ? "ACTIVE" : "DISABLED"} />
                    <button className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:border-muted">{s.status === "DISABLED" ? "Enable" : "Disable"}</button>
                  </form>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
