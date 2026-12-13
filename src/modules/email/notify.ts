import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";
import { ROLES, type RoleKey } from "@/modules/auth/permissions";
import { METHOD_LABEL } from "@/modules/payments/methods";
import { daysEta } from "./eta";
import { sendEmail } from "./send";
import { STATUS_MAILS, orderPlaced, orderStatus, paymentRefunded, paymentRejected, paymentVerified, staffInvite, staffOrderAlert, type OrderEmailData, type PaymentEmailData, type StatusMail } from "./templates";

/** Runs after the response has gone back to the customer, so email never slows down or breaks checkout. */
export function later(task: () => Promise<unknown>) {
  after(async () => {
    try { await task(); } catch (e) { console.error("Background email task failed", e); }
  });
}

/** Addresses that get new-order alerts: ORDER_NOTIFY_EMAIL, comma separated. */
export const staffRecipients = (): string[] =>
  (process.env.ORDER_NOTIFY_EMAIL ?? "").split(",").map((s) => s.trim()).filter((s) => /^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(s));

async function load(where: { id: string } | { orderNumber: string }) {
  const order = await db.order.findUnique({ where, include: { items: true, payments: { orderBy: { createdAt: "desc" }, take: 1 } } });
  if (!order) return null;
  const rule = await db.deliveryRule.findUnique({ where: { zone: order.zone } });
  const pay = order.payments[0];
  const data: OrderEmailData = {
    orderNumber: order.orderNumber, customerName: order.customerName,
    items: order.items.map((i) => ({ name: i.name, quantity: i.quantity, lineTotal: Number(i.lineTotal) })),
    subtotal: Number(order.subtotal), discount: Number(order.discount), shippingFee: Number(order.shippingFee), total: Number(order.total),
    zoneLabel: order.zone === "INSIDE_DHAKA" ? "Inside Dhaka" : "Outside Dhaka", etaText: rule ? daysEta(rule.minDays, rule.maxDays) : "a few days",
    address: [order.addressLine, order.area, order.district].filter(Boolean).join(", "),
    methodLabel: METHOD_LABEL[pay?.method ?? "CASH_ON_DELIVERY"] ?? "Payment", isCod: !pay || pay.method === "CASH_ON_DELIVERY",
    transactionId: pay?.transactionId, siteUrl: siteUrl(),
  };
  return { order, pay, data };
}

export async function notifyOrderPlaced(orderNumber: string) {
  const l = await load({ orderNumber });
  if (!l) return;
  await sendEmail({ to: l.order.customerEmail, template: "order_placed", content: orderPlaced(l.data), orderId: l.order.id });
  const staff = staffRecipients();
  if (staff.length) await sendEmail({ to: staff, template: "staff_new_order", content: staffOrderAlert(l.data, "new", siteUrl()), orderId: l.order.id });
}

export async function notifyOrderStatus(orderId: string, status: string) {
  if (!STATUS_MAILS.includes(status)) return; // Processing and Returned are internal steps; no email
  const l = await load({ id: orderId });
  if (!l) return;
  await sendEmail({ to: l.order.customerEmail, template: `order_${status.toLowerCase()}`, content: orderStatus(l.data, status as StatusMail), orderId });
}

export async function notifyPaymentDecision(paymentId: string, decision: "VERIFY" | "REJECT" | "REFUND") {
  const p = await db.payment.findUnique({ where: { id: paymentId }, select: { orderId: true, amount: true, note: true, transactionId: true } });
  if (!p) return;
  const l = await load({ id: p.orderId });
  if (!l) return;
  const data: PaymentEmailData = { ...l.data, amount: Number(p.amount), note: p.note, transactionId: p.transactionId };
  const make = decision === "VERIFY" ? paymentVerified : decision === "REJECT" ? paymentRejected : paymentRefunded;
  await sendEmail({ to: l.order.customerEmail, template: `payment_${decision === "VERIFY" ? "verified" : decision === "REJECT" ? "rejected" : "refunded"}`, content: make(data), orderId: p.orderId });
}

export async function notifyPaymentResubmitted(orderId: string) {
  const staff = staffRecipients();
  if (!staff.length) return;
  const l = await load({ id: orderId });
  if (l) await sendEmail({ to: staff, template: "staff_payment_resubmitted", content: staffOrderAlert(l.data, "payment_resubmitted", siteUrl()), orderId });
}

export async function notifyStaffInvite(args: { email: string; name?: string | null; roleKey: string; invitedBy: string; days: number }) {
  const roleName = ROLES[args.roleKey as RoleKey]?.name ?? args.roleKey;
  await sendEmail({ to: args.email, template: "staff_invite", content: staffInvite({ name: args.name, roleName, invitedBy: args.invitedBy, siteUrl: siteUrl(), days: args.days }) });
}
