import { normalizePhone } from "@/lib/phone";

export const MOBILE_METHODS = ["BKASH", "NAGAD", "ROCKET"] as const;
export type MobileMethod = (typeof MOBILE_METHODS)[number];
export type PaymentMethodKey = MobileMethod | "CASH_ON_DELIVERY";

export const METHOD_LABEL: Record<string, string> = { BKASH: "bKash", NAGAD: "Nagad", ROCKET: "Rocket", CASH_ON_DELIVERY: "Cash on Delivery" };
export const ACCOUNT_TYPE_LABEL: Record<string, string> = { PERSONAL: "Personal", MERCHANT: "Merchant" };

export const isMobileMethod = (m: string): m is MobileMethod => (MOBILE_METHODS as readonly string[]).includes(m);

/** What the customer taps in their app: personal numbers receive "Send Money", merchant numbers receive "Payment". */
export const sendAction = (accountType: string) => (accountType === "MERCHANT" ? "Payment" : "Send Money");

/** "8n7a-6d5ee4" -> "8N7A6D5EE4". Null when it can't be a transaction ID. */
export function normalizeTrxId(raw: string): string | null {
  const v = raw.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z0-9]{6,20}$/.test(v) ? v : null;
}

/**
 * Normalizes an account number. bKash and Nagad use mobile numbers (11 digits).
 * Rocket accounts are a mobile number plus one more digit (12 digits), so both lengths are accepted.
 */
export function normalizeAccountNumber(method: MobileMethod, raw: string): string | null {
  if (method !== "ROCKET") return normalizePhone(raw);
  const digits = raw.replace(/[\s-]/g, "").replace(/^\+?88/, "");
  return /^01[3-9]\d{8,9}$/.test(digits) ? digits : null;
}
