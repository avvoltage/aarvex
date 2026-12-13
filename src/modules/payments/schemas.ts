import { z } from "zod";
import { MOBILE_METHODS, normalizeAccountNumber, type MobileMethod } from "./methods";

export const accountSchema = z
  .object({
    id: z.string().max(40).optional().transform((v) => v || undefined),
    method: z.enum(MOBILE_METHODS, { message: "Choose bKash, Nagad or Rocket." }),
    number: z.string().trim().min(1, "Enter the account number."),
    accountType: z.enum(["PERSONAL", "MERCHANT"]),
    label: z.string().trim().max(60).optional().transform((v) => v || undefined),
    instructions: z.string().trim().max(300).optional().transform((v) => v || undefined),
    sortOrder: z.coerce.number().int().min(0).max(100).default(0),
  })
  .superRefine((v, ctx) => {
    if (normalizeAccountNumber(v.method as MobileMethod, v.number) === null) {
      ctx.addIssue({ code: "custom", path: ["number"], message: v.method === "ROCKET" ? "Enter the Rocket number (11 or 12 digits)." : "Enter a Bangladesh mobile number like 01712345678." });
    }
  })
  .transform((v) => ({ ...v, number: normalizeAccountNumber(v.method as MobileMethod, v.number) as string }));

export const verifySchema = z
  .object({ paymentId: z.string().min(1).max(40), decision: z.enum(["VERIFY", "REJECT", "REFUND"]), reason: z.string().trim().max(200).optional().transform((v) => v || undefined) })
  .superRefine((v, ctx) => {
    if ((v.decision === "REJECT" || v.decision === "REFUND") && !v.reason) {
      ctx.addIssue({ code: "custom", path: ["reason"], message: v.decision === "REJECT" ? "Tell the customer why it was rejected." : "Add a note about the refund." });
    }
  });

export const resubmitSchema = z.object({
  orderId: z.string().min(1).max(40),
  senderNumber: z.string().trim().max(20),
  transactionId: z.string().trim().max(40),
});

export type PaymentFormState = { ok?: boolean; message?: string; errors?: Record<string, string> } | undefined;
