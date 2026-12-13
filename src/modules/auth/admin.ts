import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { hasPermission, type PermissionKey } from "./permissions";

export interface AdminContext {
  adminId: string;
  userId: string;
  email: string;
  name: string | null;
  roles: string[];
  permissions: string[];
}

/**
 * Returns the signed-in person's staff context, or null when they are not active staff.
 * An invited admin is activated the first time they sign in with the invited (Google-verified) email,
 * as long as the invitation has not expired. Cached per request.
 */
export const getAdminContext = cache(async (): Promise<AdminContext | null> => {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();
  if (!session?.user?.id || !email) return null;

  let admin = await db.admin.findUnique({
    where: { email },
    include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
  });
  if (!admin || admin.status === "DISABLED") return null;

  if (admin.status === "INVITED") {
    if (admin.inviteExpiresAt && admin.inviteExpiresAt < new Date()) return null;
    await db.admin.update({
      where: { id: admin.id },
      data: { status: "ACTIVE", userId: session.user.id, inviteTokenHash: null, inviteExpiresAt: null },
    });
  } else if (admin.userId !== session.user.id) {
    return null; // the record is linked to a different account
  }

  const permissions = [
    ...new Set(admin.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key))),
  ];
  return {
    adminId: admin.id,
    userId: session.user.id,
    email,
    name: admin.name ?? session.user.name ?? null,
    roles: admin.roles.map((r) => r.role.key),
    permissions,
  };
});

/** For admin pages and layouts. Signed out -> sign-in. Signed in but not staff or missing permission -> 404. */
export async function requireAdmin(permission?: PermissionKey): Promise<AdminContext> {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  const ctx = await getAdminContext();
  if (!ctx || (permission && !hasPermission(ctx.permissions, permission))) notFound();
  return ctx;
}

/** For server actions: the staff context if they hold the permission, otherwise null. Never trust the page that sent the form. */
export async function authorize(permission: PermissionKey): Promise<AdminContext | null> {
  const ctx = await getAdminContext();
  return ctx && hasPermission(ctx.permissions, permission) ? ctx : null;
}
