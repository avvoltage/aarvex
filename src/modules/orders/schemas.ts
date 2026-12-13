import { z } from "zod";
import { normalizePhone } from "@/lib/phone";
import { MOBILE_METHODS, isMobileMethod, normalizeAccountNumber, normalizeTrxId } from "@/modules/payments/methods";

export { normalizePhone };

const text = (label: string, min: number, max: number) =>
  z.string().trim().min(min, `Enter ${label}.`).max(max, `${label[0].toUpperCase() + label.slice(1)} is too long.`);

export const checkoutSchema = z
  .object({
    customerName: text("your full name", 3, 80),
    customerEmail: z.string().trim().toLowerCase().email("Enter a valid email address.").max(120),
    customerPhone: z.string().trim().refine((v) => normalizePhone(v) !== null, "Enter a Bangladesh mobile number like 01712345678.")
      .transform((v) => normalizePhone(v) as string),
    district: text("your district", 2, 60),
    area: text("your area", 2, 80),
    addressLine: text("your full address", 8, 200),
    postalCode: z.string().trim().max(10).optional().transform((v) => v || undefined),
    notes: z.string().trim().max(300).optional().transform((v) => v || undefined),
    zone: z.enum(["INSIDE_DHAKA", "OUTSIDE_DHAKA"], { message: "Choose a delivery area." }),
    paymentMethod: z.enum(["CASH_ON_DELIVERY", ...MOBILE_METHODS], { message: "Choose a payment method." }),
    // Only needed for bKash, Nagad and Rocket: the number paid from and the transaction ID from the app.
    senderNumber: z.string().trim().max(20).optional(),
    transactionId: z.string().trim().max(40).optional(),
  })
  .superRefine((v, ctx) => {
    if (!isMobileMethod(v.paymentMethod)) return;
    if (!v.senderNumber || normalizeAccountNumber(v.paymentMethod, v.senderNumber) === null) {
      ctx.addIssue({ code: "custom", path: ["senderNumber"], message: "Enter the number you paid from." });
    }
    if (!v.transactionId || normalizeTrxId(v.transactionId) === null) {
      ctx.addIssue({ code: "custom", path: ["transactionId"], message: "Enter the transaction ID from your payment message (6–20 letters and numbers)." });
    }
  })
  .transform((v) => ({
    ...v,
    senderNumber: isMobileMethod(v.paymentMethod) ? normalizeAccountNumber(v.paymentMethod, v.senderNumber ?? "") ?? undefined : undefined,
    transactionId: isMobileMethod(v.paymentMethod) ? normalizeTrxId(v.transactionId ?? "") ?? undefined : undefined,
  }));

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export type CheckoutState = { errors?: Partial<Record<keyof CheckoutInput, string>>; message?: string } | undefined;
