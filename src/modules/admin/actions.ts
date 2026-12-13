"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { authorize } from "@/modules/auth/admin";
import { logAudit } from "@/modules/auth/audit";
import { later, notifyStaffInvite } from "@/modules/email/notify";
import { adjustStock, changeOrderStatus } from "@/services/admin-order-service";
import { inviteSchema, orderStatusSchema, productStatusSchema, staffStatusSchema, stockAdjustSchema, type AdminFormState } from "./schemas";

const DENIED = { ok: false, message: "You don’t have permission to do this." } as const;
const firstError = (e: { issues: { message: string }[] }) => ({ ok: false, message: e.issues[0]?.message ?? "Check the form and try again." });

// Every action re-checks the permission on the server; hiding a button in the page is not protection.

export async function updateOrderStatusAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const actor = await authorize("orders:update");
  if (!actor) return DENIED;
  const parsed = orderStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstError(parsed.error);
  const result = await changeOrderStatus(actor, parsed.data.orderId, parsed.data.status);
  revalidatePath("/admin", "layout");
  return result;
}

export async function adjustStockAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const actor = await authorize("inventory:adjust");
  if (!actor) return DENIED;
  const parsed = stockAdjustSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstError(parsed.error);
  const result = await adjustStock(actor, parsed.data.productId, parsed.data.delta, parsed.data.reason);
  revalidatePath("/admin/inventory");
  return result;
}

export async function setProductStatusAction(formData: FormData) {
  const actor = await authorize("products:write");
  if (!actor) return;
  const parsed = productStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const p = await db.product.update({ where: { id: parsed.data.productId }, data: { status: parsed.data.status }, select: { sku: true } });
  await logAudit(actor, { action: "product.status_changed", entityType: "Product", entityId: parsed.data.productId, metadata: { sku: p.sku, status: parsed.data.status } });
  revalidatePath("/admin/products");
  revalidatePath("/shop");
}

/** Creates an invitation. The person becomes staff the first time they sign in with this Google email, within 7 days. */
export async function inviteStaffAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const actor = await authorize("staff:manage");
  if (!actor) return DENIED;
  const parsed = inviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstError(parsed.error);
  const { email, name, role } = parsed.data;
  if (await db.admin.findUnique({ where: { email } })) return { ok: false, message: "This email already has a staff account or invitation." };

  const roleRow = await db.role.findUnique({ where: { key: role } });
  if (!roleRow) return { ok: false, message: "That role doesn’t exist." };
  const admin = await db.admin.create({
    data: { email, name, status: "INVITED", invitedById: actor.adminId, inviteExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), roles: { create: { roleId: roleRow.id } } },
  });
  await logAudit(actor, { action: "staff.invited", entityType: "Admin", entityId: admin.id, metadata: { email, role } });
  revalidatePath("/admin/staff");
  later(() => notifyStaffInvite({ email, name, roleKey: role, invitedBy: actor.name ?? actor.email, days: 7 }));
  return { ok: true, message: `Invitation created for ${email}. We’ve emailed them (if email is set up). They can sign in with that Google account within 7 days.` };
}

export async function setStaffStatusAction(formData: FormData) {
  const actor = await authorize("staff:manage");
  if (!actor) return;
  const parsed = staffStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { adminId, status } = parsed.data;
  if (adminId === actor.adminId) return; // nobody can lock themselves out

  if (status === "DISABLED") {
    const target = await db.admin.findUnique({ where: { id: adminId }, include: { roles: { include: { role: true } } } });
    const isSuper = target?.roles.some((r) => r.role.key === "super_admin");
    if (isSuper) {
      const supers = await db.admin.count({ where: { status: "ACTIVE", roles: { some: { role: { key: "super_admin" } } } } });
      if (supers <= 1) return; // always keep one active Super Admin
    }
  }
  const current = await db.admin.findUnique({ where: { id: adminId }, select: { userId: true } });
  // A person who never signed in goes back to "invited" with a fresh 7-day window, not straight to active.
  const data = status === "ACTIVE" && !current?.userId
    ? { status: "INVITED" as const, inviteExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
    : { status };
  await db.admin.update({ where: { id: adminId }, data });
  await logAudit(actor, { action: status === "DISABLED" ? "staff.disabled" : "staff.enabled", entityType: "Admin", entityId: adminId });
  revalidatePath("/admin/staff");
}
