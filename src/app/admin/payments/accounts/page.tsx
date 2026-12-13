import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, adminInput } from "@/components/admin/action-form";
import { db } from "@/lib/db";
import { requireAdmin } from "@/modules/auth/admin";
import { deleteAccountAction, saveAccountAction, setAccountActiveAction } from "@/modules/payments/actions";
import { ACCOUNT_TYPE_LABEL, METHOD_LABEL, MOBILE_METHODS } from "@/modules/payments/methods";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment numbers — Admin", robots: { index: false } };

export default async function PaymentAccounts() {
  await requireAdmin("settings:manage");
  const accounts = await db.paymentAccount.findMany({ orderBy: [{ method: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });

  return (
    <div className="max-w-3xl">
      <Link href="/admin/payments" className="text-sm text-muted hover:text-foreground">← Payments</Link>
      <h1 className="mb-1 mt-2 text-3xl font-extrabold">Payment numbers</h1>
      <p className="mb-6 text-muted">Customers are shown these numbers at checkout. Only Super Admin can change them, and every change is recorded in the audit log. If a method has several active numbers, the one with the lowest order is shown.</p>

      <section className="mb-6 rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-lg font-bold">Add a number</h2>
        <ActionForm action={saveAccountAction} submit="Add number">
          <select name="method" aria-label="Method" defaultValue="" className={adminInput}>
            <option value="" disabled>Method</option>
            {MOBILE_METHODS.map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}
          </select>
          <input name="number" placeholder="Account number" aria-label="Account number" inputMode="numeric" className={`${adminInput} w-44`} />
          <select name="accountType" aria-label="Account type" defaultValue="PERSONAL" className={adminInput}>
            <option value="PERSONAL">Personal (Send Money)</option>
            <option value="MERCHANT">Merchant (Payment)</option>
          </select>
          <input name="label" placeholder="Label (optional)" aria-label="Label" className={`${adminInput} w-44`} />
          <input name="instructions" placeholder="Extra instructions (optional)" aria-label="Instructions" className={`${adminInput} min-w-[220px] flex-1`} />
          <input name="sortOrder" type="number" min={0} defaultValue={0} aria-label="Order" title="Lower shows first" className={`${adminInput} w-20`} />
        </ActionForm>
      </section>

      <div className="grid gap-3">
        {accounts.map((a) => (
          <section key={a.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 ${a.isActive ? "" : "opacity-60"}`}>
            <div>
              <p className="font-semibold">{METHOD_LABEL[a.method]} · <span className="select-all">{a.number}</span> <span className="ml-1 text-xs font-normal text-muted">{ACCOUNT_TYPE_LABEL[a.accountType]}{a.label && `, ${a.label}`}</span></p>
              {a.instructions && <p className="text-[13px] text-muted">{a.instructions}</p>}
              <p className="text-[13px] text-muted">{a.isActive ? "Shown at checkout" : "Hidden from customers"} · order {a.sortOrder}</p>
            </div>
            <div className="flex items-center gap-2">
              <form action={setAccountActiveAction}>
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="active" value={a.isActive ? "0" : "1"} />
                <button className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:border-muted">{a.isActive ? "Disable" : "Enable"}</button>
              </form>
              <form action={deleteAccountAction}>
                <input type="hidden" name="id" value={a.id} />
                <button className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold text-muted hover:border-danger hover:text-danger">Delete</button>
              </form>
            </div>
          </section>
        ))}
        {!accounts.length && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted">No numbers yet. Until you add one, customers can only choose Cash on Delivery.</p>}
      </div>
    </div>
  );
}
