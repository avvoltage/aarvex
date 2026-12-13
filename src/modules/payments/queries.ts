import "server-only";
import { db } from "@/lib/db";
import { MOBILE_METHODS, type MobileMethod } from "./methods";

export interface PaymentOption { method: MobileMethod; number: string; accountType: string; label: string | null; instructions: string | null }

/** The account customers are told to pay for each method (first active one by sort order). Methods with no active account are left out. */
export async function getPaymentOptions(): Promise<PaymentOption[]> {
  const rows = await db.paymentAccount.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return MOBILE_METHODS.flatMap((m) => {
    const a = rows.find((r) => r.method === m);
    return a ? [{ method: m, number: a.number, accountType: a.accountType, label: a.label, instructions: a.instructions }] : [];
  });
}
