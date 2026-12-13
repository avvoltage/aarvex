"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { authorize } from "@/modules/auth/admin";
import { logAudit } from "@/modules/auth/audit";
import { later, notifyPaymentDecision, notifyPaymentResubmitted } from "@/modules/email/notify";
import { isMobileMethod, normalizeAccountNumber, normalizeTrxId } from "./methods";
import { accountSchema, resubmitSchema, verifySchema, type PaymentFormState } from "./schemas";

const DENIED = { ok: false, message: "You don’t have permission to do this." } as const;
const fieldErrors = (e: z.ZodError) => { const o: Record<string, string> = {}; for (const i of e.issues) o[String(i.path[0])] ??= i.message; return o; };
const sameTrx = (e: unknown) => JSON.stringify((e as { meta?: unknown })?.meta ?? {}).includes("transactionId");

// ───────── Store payment numbers (Super Admin only: changing where money goes is sensitive) ─────────

export async function saveAccountAction(_prev: PaymentFormState, formData: FormData): Promise<PaymentFormState> {
  const actor = await authorize("settings:manage");
  if (!actor) return DENIED;
  const parsed = accountSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form.", errors: fieldErrors(parsed.error) };
  const { id, ...data } = parsed.data;
  try {
    const saved = id ? await db.paymentAccount.update({ where: { id }, data }) : await db.paymentAccount.create({ data });
    await logAudit(actor, { action: id ? "payment_account.updated" : "payment_account.created", entityType: "PaymentAccount", entityId: saved.id, metadata: { method: data.method, number: data.number } });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, message: "That number is already added for this method." };
    throw e;
  }
  revalidatePath("/admin/payments/accounts");
  revalidatePath("/checkout");
  return { ok: true, message: "Payment number saved." };
}

export async function setAccountActiveAction(formData: FormData) {
  const actor = await authorize("settings:manage");
  const id = z.string().min(1).max(40).safeParse(formData.get("id"));
  if (!actor || !id.success) return;
  const isActive = formData.get("active") === "1";
  await db.paymentAccount.update({ where: { id: id.data }, data: { isActive } });
  await logAudit(actor, { action: isActive ? "payment_account.enabled" : "payment_account.disabled", entityType: "PaymentAccount", entityId: id.data });
  revalidatePath("/admin/payments/accounts");
  revalidatePath("/checkout");
}

export async function deleteAccountAction(formData: FormData) {
  const actor = await authorize("settings:manage");
  const id = z.string().min(1).max(40).safeParse(formData.get("id"));
  if (!actor || !id.success) return;
  const a = await db.paymentAccount.delete({ where: { id: id.data } }); // past payments keep their own copy of the number
  await logAudit(actor, { action: "payment_account.deleted", entityType: "PaymentAccount", entityId: id.data, metadata: { method: a.method, number: a.number } });
  revalidatePath("/admin/payments/accounts");
  revalidatePath("/checkout");
}

// ───────── Verifying payments ─────────

/** Staff checked the transaction in their app: mark it verified, rejected (with a reason), or refunded. */
export async function reviewPaymentAction(_prev: PaymentFormState, formData: FormData): Promise<PaymentFormState> {
  const actor = await authorize("payments:verify");
  if (!actor) return DENIED;
  const parsed = verifySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const { paymentId, decision, reason } = parsed.data;

  const from = decision === "REFUND" ? "SUCCESSFUL" : "PENDING";
  const to = decision === "VERIFY" ? "SUCCESSFUL" : decision === "REJECT" ? "FAILED" : "REFUNDED";
  const result = await db.$transaction(async (tx) => {
    const p = await tx.payment.findUnique({ where: { id: paymentId }, include: { order: { select: { orderNumber: true } } } });
    if (!p || p.method === "CASH_ON_DELIVERY") return { ok: false, message: "Payment not found." };
    // Only moves if it is still in the expected state, so two staff can't both act on it.
    const moved = await tx.payment.updateMany({
      where: { id: paymentId, status: from },
      data: { status: to, verifiedById: actor.adminId, verifiedAt: decision === "VERIFY" ? new Date() : undefined, note: reason },
    });
    if (moved.count === 0) return { ok: false, message: "This payment was already handled. Refresh the page." };
    await logAudit(actor, { action: `payment.${decision.toLowerCase()}`, entityType: "Payment", entityId: paymentId, metadata: { order: p.order.orderNumber, method: p.method, transactionId: p.transactionId, amount: p.amount.toString(), reason } }, undefined, tx);
    return { ok: true, message: decision === "VERIFY" ? `Payment verified for ${p.order.orderNumber}.` : decision === "REJECT" ? `Payment rejected for ${p.order.orderNumber}.` : `Marked as refunded for ${p.order.orderNumber}.` };
  });
  revalidatePath("/admin/payments");
  revalidatePath("/admin/orders", "layout");
  if (result.ok) later(() => notifyPaymentDecision(paymentId, decision));
  return result;
}

// ───────── Customer: send a new transaction ID after a rejected payment ─────────

export async function resubmitPaymentAction(_prev: PaymentFormState, formData: FormData): Promise<PaymentFormState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Sign in to update your payment." };
  const limited = await rateLimited("payment", session.user.id);
  if (limited) return { ok: false, message: limited };
  const parsed = resubmitSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "Check the form and try again." };

  const order = await db.order.findFirst({ where: { id: parsed.data.orderId, userId: session.user.id }, include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } } });
  const last = order?.payments[0];
  if (!order || !last || !isMobileMethod(last.method)) return { ok: false, message: "We couldn’t find that order." };
  if (order.status !== "PENDING" || last.status !== "FAILED") return { ok: false, message: "This payment can’t be changed right now." };

  const sender = normalizeAccountNumber(last.method, parsed.data.senderNumber);
  const trx = normalizeTrxId(parsed.data.transactionId);
  if (!sender) return { ok: false, message: "Enter the number you paid from.", errors: { senderNumber: "Enter the number you paid from." } };
  if (!trx) return { ok: false, message: "Enter the transaction ID from your payment message.", errors: { transactionId: "6–20 letters and numbers." } };

  try {
    await db.payment.create({ data: { orderId: order.id, method: last.method, status: "PENDING", amount: last.amount, senderNumber: sender, transactionId: trx, receivedAccount: last.receivedAccount } });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002" && sameTrx(e)) return { ok: false, message: "This transaction ID has already been used.", errors: { transactionId: "Already used on an order." } };
    throw e;
  }
  revalidatePath("/account/orders");
  revalidatePath("/admin/payments");
  later(() => notifyPaymentResubmitted(order.id));
  return { ok: true, message: "Thanks. We’ll check it and confirm your order." };
}
