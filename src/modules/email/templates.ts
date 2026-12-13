import { formatPrice } from "@/lib/format";
import type { EmailContent } from "./render";

export interface OrderEmailData {
  orderNumber: string;
  customerName: string;
  items: { name: string; quantity: number; lineTotal: number }[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  zoneLabel: string; // "Inside Dhaka"
  etaText: string; // "1–2 days"
  address: string; // one line
  methodLabel: string; // "bKash" or "Cash on Delivery"
  isCod: boolean;
  transactionId?: string | null;
  siteUrl: string;
}

const first = (name: string) => name.trim().split(/\s+/)[0] || "there";
const orderUrl = (d: { siteUrl: string; orderNumber: string }) => `${d.siteUrl}/order/${encodeURIComponent(d.orderNumber)}`;

export function orderPlaced(d: OrderEmailData): EmailContent {
  return {
    subject: `We received your order ${d.orderNumber}`,
    heading: `Thank you, ${first(d.customerName)}. Your order is placed.`,
    paragraphs: [
      d.isCod
        ? `We may call you to confirm it before it ships. Please keep ${formatPrice(d.total)} ready to pay in cash when it arrives.`
        : `We have your ${d.methodLabel} payment details${d.transactionId ? ` (transaction ID ${d.transactionId})` : ""}. We check each payment by hand, then confirm your order. We’ll email you as soon as that is done.`,
    ],
    items: d.items.map((i) => ({ name: i.name, quantity: i.quantity, total: formatPrice(i.lineTotal) })),
    rows: [
      ["Order number", d.orderNumber],
      ["Subtotal", formatPrice(d.subtotal)],
      ...(d.discount > 0 ? [["Discount", `-${formatPrice(d.discount)}`] as [string, string]] : []),
      ["Delivery", d.shippingFee ? formatPrice(d.shippingFee) : "Free"],
      ["Total", formatPrice(d.total)],
      ["Payment", d.isCod ? "Cash on Delivery" : `${d.methodLabel} (awaiting verification)`],
      ["Deliver to", `${d.address} (${d.zoneLabel})`],
      ["Estimated delivery", d.etaText],
    ],
    cta: { label: "View your order", url: orderUrl(d) },
    after: ["Keep this email. You can quote the order number if you contact us."],
  };
}

export type StatusMail = "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export const STATUS_MAILS: readonly string[] = ["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

export function orderStatus(d: OrderEmailData, status: StatusMail): EmailContent {
  const base = { rows: [["Order number", d.orderNumber], ["Total", formatPrice(d.total)]] as [string, string][], cta: { label: "View your order", url: orderUrl(d) } };
  switch (status) {
    case "CONFIRMED":
      return { ...base, subject: `Your order ${d.orderNumber} is confirmed`, heading: "Your order is confirmed", paragraphs: [`Thank you, ${first(d.customerName)}. We’re getting your order ready and will email you when it ships.`] };
    case "SHIPPED":
      return { ...base, subject: `Your order ${d.orderNumber} is on its way`, heading: "Your order is on its way", paragraphs: [`It should reach you in about ${d.etaText}. Please keep your phone on in case the delivery person calls.`, ...(d.isCod ? [`Please have ${formatPrice(d.total)} ready to pay in cash.`] : [])] };
    case "DELIVERED":
      return { ...base, subject: `Your order ${d.orderNumber} was delivered`, heading: "Your order was delivered", paragraphs: [`We hope you enjoy your purchase, ${first(d.customerName)}.`, "If anything isn’t right, contact us as soon as you can. You can also review your products from your account."], cta: { label: "Review your products", url: `${d.siteUrl}/account/reviews` } };
    case "CANCELLED":
      return { ...base, subject: `Your order ${d.orderNumber} was cancelled`, heading: "Your order was cancelled", paragraphs: ["Your order has been cancelled and the items put back in stock.", ...(d.isCod ? [] : ["If you already paid, we’ll be in touch about your refund. You can also contact us with your order number."])] };
  }
}

export interface PaymentEmailData extends OrderEmailData { amount: number; note?: string | null }

export function paymentVerified(d: PaymentEmailData): EmailContent {
  return {
    subject: `Payment received for order ${d.orderNumber}`,
    heading: "We’ve verified your payment",
    paragraphs: [`Thank you, ${first(d.customerName)}. Your ${d.methodLabel} payment of ${formatPrice(d.amount)} matched our records. We’ll confirm your order shortly.`],
    rows: [["Order number", d.orderNumber], ["Payment", `${d.methodLabel}${d.transactionId ? `, ${d.transactionId}` : ""}`]],
    cta: { label: "View your order", url: orderUrl(d) },
  };
}

export function paymentRejected(d: PaymentEmailData): EmailContent {
  return {
    subject: `We couldn’t verify your payment for order ${d.orderNumber}`,
    heading: "We couldn’t verify your payment",
    paragraphs: [
      `Hello ${first(d.customerName)}, we couldn’t match your ${d.methodLabel} payment${d.transactionId ? ` (transaction ID ${d.transactionId})` : ""} to our records.`,
      ...(d.note ? [`Reason: ${d.note}`] : []),
      "Your order is on hold. If you paid, please send us the correct transaction ID and the number you paid from.",
    ],
    rows: [["Order number", d.orderNumber], ["Amount to pay", formatPrice(d.amount)]],
    cta: { label: "Send correct details", url: `${d.siteUrl}/account/orders` },
    after: ["If you checked out as a guest, reply to this email or contact us with your order number and the correct transaction ID."],
  };
}

export function paymentRefunded(d: PaymentEmailData): EmailContent {
  return {
    subject: `Refund for order ${d.orderNumber}`,
    heading: "Your refund has been sent",
    paragraphs: [`We’ve refunded ${formatPrice(d.amount)} for your ${d.methodLabel} payment.${d.note ? ` ${d.note}` : ""}`, "It may take a little while to show in your account."],
    rows: [["Order number", d.orderNumber]],
  };
}

export function staffOrderAlert(d: OrderEmailData, kind: "new" | "payment_resubmitted", adminUrl: string): EmailContent {
  const mobile = !d.isCod;
  return {
    subject: kind === "payment_resubmitted" ? `[Payment to verify] ${d.orderNumber} · new transaction ID` : `[New order] ${d.orderNumber} · ${formatPrice(d.total)} · ${d.methodLabel}`,
    heading: kind === "payment_resubmitted" ? "A customer sent new payment details" : mobile ? "New order: payment to verify" : "New order",
    paragraphs: [mobile ? `Check the ${d.methodLabel} transaction ${d.transactionId ?? ""} for ${formatPrice(d.total)} in your app, then verify or reject it.` : "A Cash on Delivery order is waiting to be confirmed."],
    items: d.items.map((i) => ({ name: i.name, quantity: i.quantity, total: formatPrice(i.lineTotal) })),
    rows: [["Order", d.orderNumber], ["Customer", d.customerName], ["Total", formatPrice(d.total)], ["Payment", d.methodLabel], ["Deliver to", `${d.address} (${d.zoneLabel})`]],
    cta: { label: mobile ? "Open payments" : "Open order", url: mobile ? `${adminUrl}/admin/payments` : `${adminUrl}/admin/orders/${encodeURIComponent(d.orderNumber)}` },
  };
}

export function staffInvite(args: { name?: string | null; roleName: string; invitedBy: string; siteUrl: string; days: number }): EmailContent {
  return {
    subject: "You’ve been invited to the AARVEX admin panel",
    heading: args.name ? `Hello ${first(args.name)}, you’ve been invited` : "You’ve been invited",
    paragraphs: [
      `${args.invitedBy} added you to the AARVEX admin panel as ${args.roleName}.`,
      `To accept, sign in with the Google account that received this email within ${args.days} days. No password is needed.`,
    ],
    cta: { label: "Sign in", url: `${args.siteUrl}/sign-in` },
    after: ["If you weren’t expecting this, you can ignore this email. Nothing happens unless you sign in."],
  };
}
