import { z } from "zod";
import { normalizePhone } from "@/modules/orders/schemas";

export const MAX_ADDRESSES = 10;
const text = (label: string, min: number, max: number) => z.string().trim().min(min, `Enter ${label}.`).max(max, `${label[0].toUpperCase() + label.slice(1)} is too long.`);

export const addressSchema = z.object({
  id: z.string().max(40).optional().transform((v) => v || undefined),
  label: text("a label like Home or Office", 2, 30),
  fullName: text("the recipient’s name", 3, 80),
  phone: z.string().trim().refine((v) => normalizePhone(v) !== null, "Enter a Bangladesh mobile number like 01712345678.").transform((v) => normalizePhone(v) as string),
  district: text("the district", 2, 60),
  area: text("the area", 2, 80),
  line1: text("the full address", 8, 200),
  postalCode: z.string().trim().max(10).optional().transform((v) => v || undefined),
});

export type AddressFormState = { ok?: boolean; message?: string; errors?: Record<string, string> } | undefined;
