import "server-only";
import { db } from "@/lib/db";
import { logAudit } from "@/modules/auth/audit";
import type { AdminContext } from "@/modules/auth/admin";
import { later, notifyOrderStatus } from "@/modules/email/notify";
import { canTransition, restocks, statusLabel, type OrderStatus } from "@/modules/orders/status";

/** Moves an order to a new status. Cancelling or returning puts the stock back. All in one transaction. */
export async function changeOrderStatus(actor: AdminContext, orderId: string, to: OrderStatus): Promise<{ ok: boolean; message: string }> {
  try {
    const result = await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, payments: { select: { method: true, status: true } } } });
      if (!order) return { ok: false, message: "Order not found." };
      const from = order.status as OrderStatus;
      if (!canTransition(from, to)) return { ok: false, message: `An order that is ${statusLabel(from)} can’t be set to ${statusLabel(to)}.` };

      // Orders paid by bKash, Nagad or Rocket can't be confirmed until staff have verified a payment.
      if (to === "CONFIRMED" && order.payments.length && !order.payments.some((p) => p.method === "CASH_ON_DELIVERY") && !order.payments.some((p) => p.status === "SUCCESSFUL")) {
        return { ok: false, message: "Verify the customer’s payment first (Payments page), then confirm the order." };
      }

      // Only succeeds if nobody else changed the status in the meantime.
      const moved = await tx.order.updateMany({ where: { id: orderId, status: from }, data: { status: to } });
      if (moved.count === 0) return { ok: false, message: "Someone else just updated this order. Refresh and try again." };

      if (restocks(to)) {
        for (const item of order.items) {
          if (!item.productId) continue;
          const inv = await tx.inventory.findUnique({ where: { productId: item.productId } });
          if (!inv) continue;
          await tx.inventory.update({ where: { id: inv.id }, data: { available: { increment: item.quantity } } });
          await tx.stockMovement.create({ data: { inventoryId: inv.id, type: "RETURNED", quantity: item.quantity, orderId, adminId: actor.adminId, reason: `Order ${statusLabel(to).toLowerCase()}` } });
          await tx.product.update({ where: { id: item.productId }, data: { soldCount: { decrement: item.quantity } } });
        }
      }

      // Payment status follows its own rules; Cash on Delivery is collected on delivery.
      if (to === "DELIVERED") await tx.payment.updateMany({ where: { orderId, method: "CASH_ON_DELIVERY", status: "PENDING" }, data: { status: "SUCCESSFUL" } });
      if (to === "CANCELLED") await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
      if (to === "RETURNED") await tx.payment.updateMany({ where: { orderId, status: "SUCCESSFUL" }, data: { status: "REFUNDED" } });

      if (to === "SHIPPED") await tx.shipment.create({ data: { orderId, status: "IN_TRANSIT", shippedAt: new Date() } });
      if (to === "DELIVERED") await tx.shipment.updateMany({ where: { orderId, status: "IN_TRANSIT" }, data: { status: "DELIVERED", deliveredAt: new Date() } });

      await logAudit(actor, { action: "order.status_changed", entityType: "Order", entityId: orderId, metadata: { orderNumber: order.orderNumber, from, to } }, undefined, tx);
      return { ok: true, message: `Order ${order.orderNumber} is now ${statusLabel(to)}.` };
    });
    if (result.ok) later(() => notifyOrderStatus(orderId, to));
    return result;
  } catch (e) {
    console.error("changeOrderStatus failed", e);
    return { ok: false, message: "Couldn’t update the order. Please try again." };
  }
}

/** Adds or removes stock by hand. Removing never takes the count below zero. */
export async function adjustStock(actor: AdminContext, productId: string, delta: number, reason: string): Promise<{ ok: boolean; message: string }> {
  try {
    return await db.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId }, select: { sku: true } });
      if (!product) return { ok: false, message: "Product not found." };
      let inv = await tx.inventory.findUnique({ where: { productId } });
      if (!inv) {
        if (delta < 0) return { ok: false, message: "There is no stock to remove." };
        inv = await tx.inventory.create({ data: { productId, available: 0 } });
      }
      const changed = await tx.inventory.updateMany({
        where: delta < 0 ? { id: inv.id, available: { gte: -delta } } : { id: inv.id },
        data: { available: delta < 0 ? { decrement: -delta } : { increment: delta } },
      });
      if (changed.count === 0) return { ok: false, message: "Not enough stock to remove that many." };
      await tx.stockMovement.create({ data: { inventoryId: inv.id, type: delta > 0 ? "RESTOCK" : "ADJUSTMENT", quantity: delta, reason, adminId: actor.adminId } });
      await logAudit(actor, { action: "inventory.adjusted", entityType: "Product", entityId: productId, metadata: { sku: product.sku, delta, reason } }, undefined, tx);
      return { ok: true, message: `Stock for ${product.sku} changed by ${delta > 0 ? "+" : ""}${delta}.` };
    });
  } catch (e) {
    console.error("adjustStock failed", e);
    return { ok: false, message: "Couldn’t adjust the stock. Please try again." };
  }
}
