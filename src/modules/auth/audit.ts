import { db } from "@/lib/db";
import type { AdminContext } from "./admin";

interface AuditEntry {
  action: string; // e.g. "order.status_changed"
  entityType: string; // e.g. "Order"
  entityId?: string;
  metadata?: Record<string, unknown>;
}

/** Records who did what to which record. Call it for every important admin action. */
export async function logAudit(
  actor: AdminContext,
  entry: AuditEntry,
  ipAddress?: string,
  client: Pick<typeof db, "auditLog"> = db, // pass the transaction client to log inside the same transaction
) {
  await client.auditLog.create({
    data: {
      adminId: actor.adminId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      metadata: entry.metadata as object | undefined,
      ipAddress,
    },
  });
}
