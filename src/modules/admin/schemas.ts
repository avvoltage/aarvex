import { z } from "zod";
import { ORDER_STATUSES } from "@/modules/orders/status";
import { ROLES } from "@/modules/auth/permissions";

export const orderStatusSchema = z.object({ orderId: z.string().min(1).max(40), status: z.enum(ORDER_STATUSES) });

export const stockAdjustSchema = z.object({
  productId: z.string().min(1).max(40),
  delta: z.coerce.number().int().min(-1000).max(1000).refine((n) => n !== 0, "Enter a change other than 0."),
  reason: z.string().trim().min(3, "Add a short reason.").max(200),
});

export const productStatusSchema = z.object({
  productId: z.string().min(1).max(40),
  status: z.enum(["PUBLISHED", "ARCHIVED", "DRAFT"]),
});

const INVITABLE = Object.keys(ROLES).filter((k) => k !== "super_admin") as [string, ...string[]];
export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(120),
  name: z.string().trim().max(80).optional().transform((v) => v || undefined),
  role: z.enum(INVITABLE, { message: "Choose a role." }),
});

export const staffStatusSchema = z.object({ adminId: z.string().min(1).max(40), status: z.enum(["ACTIVE", "DISABLED"]) });

export type AdminFormState = { ok?: boolean; message?: string } | undefined;
