import "server-only";
import { db } from "@/lib/db";
import { fromMinor, toMinor } from "@/lib/money";
import { getCouponRule } from "@/modules/cart/cart";
import { calculateTotals } from "@/modules/orders/pricing";
import { generateOrderNumber } from "@/modules/orders/order-number";
import type { CheckoutInput } from "@/modules/orders/schemas";
import { later, notifyOrderPlaced } from "@/modules/email/notify";

export class OrderError extends Error {
  constructor(public code: "EMPTY_CART" | "OUT_OF_STOCK" | "COUPON" | "DELIVERY" | "PAYMENT", message: string) {
    super(message);
  }
}

export type PlaceOrderResult = { ok: true; orderNumber: string } | { ok: false; code: OrderError["code"] | "UNKNOWN"; message: string };

/**
 * Creates an order from a cart in one database transaction:
 * prices, delivery fee and coupon are recalculated here, stock is taken with a conditional update
 * (so two buyers can't both get the last item), and the cart is emptied. If anything fails, nothing is saved.
 */
export async function placeOrder(args: { input: CheckoutInput; cartId: string; userId?: string; couponCode?: string }): Promise<PlaceOrderResult> {
  // One transaction ID can only pay one order. Checked up front for a friendly message; the database enforces it too.
  if (args.input.transactionId && (await db.payment.findUnique({ where: { transactionId: args.input.transactionId }, select: { id: true } }))) {
    return { ok: false, code: "PAYMENT", message: "This transaction ID has already been used on another order. Check the ID in your payment message." };
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const orderNumber = await db.$transaction(async (tx) => {
        const items = await tx.cartItem.findMany({
          where: { cartId: args.cartId, product: { status: "PUBLISHED" } },
          include: { product: { include: { inventory: true } } },
        });
        if (!items.length) throw new OrderError("EMPTY_CART", "Your cart is empty.");

        const rule = await tx.deliveryRule.findUnique({ where: { zone: args.input.zone } });
        if (!rule) throw new OrderError("DELIVERY", "Delivery isn’t available for this area right now.");

        const lines = items.map((i) => ({ item: i, unitPriceMinor: toMinor(i.product.price), quantity: i.quantity }));
        const coupon = await getCouponRule(args.couponCode);
        const totals = calculateTotals({
          lines, coupon: coupon?.rule,
          rule: { feeMinor: toMinor(rule.fee), freeOverMinor: rule.freeOver ? toMinor(rule.freeOver) : null },
        });
        if (args.couponCode && (!coupon || totals.couponError)) {
          throw new OrderError("COUPON", totals.couponError ?? "That coupon code isn’t valid.");
        }

        // Mobile payments are sent to a number the store publishes. Keep a copy of the number the customer was shown.
        let receivedAccount: string | undefined;
        if (args.input.paymentMethod !== "CASH_ON_DELIVERY") {
          const account = await tx.paymentAccount.findFirst({ where: { method: args.input.paymentMethod, isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
          if (!account) throw new OrderError("PAYMENT", "This payment method isn’t available right now. Please choose another.");
          receivedAccount = account.number;
        }

        const orderNumber = generateOrderNumber();
        const order = await tx.order.create({
          data: {
            orderNumber, userId: args.userId, status: "PENDING", zone: args.input.zone,
            customerName: args.input.customerName, customerEmail: args.input.customerEmail, customerPhone: args.input.customerPhone,
            district: args.input.district, area: args.input.area, addressLine: args.input.addressLine,
            postalCode: args.input.postalCode, notes: args.input.notes,
            subtotal: fromMinor(totals.subtotalMinor), discount: fromMinor(totals.discountMinor),
            shippingFee: fromMinor(totals.shippingMinor), total: fromMinor(totals.totalMinor),
            couponId: coupon && totals.discountMinor > 0 ? coupon.id : undefined,
            items: {
              create: lines.map((l) => ({
                productId: l.item.productId, name: l.item.product.name, sku: l.item.product.sku, quantity: l.quantity,
                unitPrice: fromMinor(l.unitPriceMinor), lineTotal: fromMinor(l.unitPriceMinor * l.quantity),
              })),
            },
            payments: {
              create: {
                method: args.input.paymentMethod, status: "PENDING", amount: fromMinor(totals.totalMinor),
                senderNumber: args.input.senderNumber, transactionId: args.input.transactionId, receivedAccount,
              },
            },
          },
          select: { id: true, orderNumber: true },
        });

        for (const l of lines) {
          const inv = l.item.product.inventory;
          // Only succeeds while enough stock remains; the check and the change are one atomic statement.
          const taken = inv
            ? await tx.inventory.updateMany({ where: { id: inv.id, available: { gte: l.quantity } }, data: { available: { decrement: l.quantity } } })
            : { count: 0 };
          if (!inv || taken.count === 0) {
            throw new OrderError("OUT_OF_STOCK", `Sorry, “${l.item.product.name}” just ran out of stock. Please update your cart.`);
          }
          await tx.stockMovement.create({ data: { inventoryId: inv.id, type: "SOLD", quantity: -l.quantity, orderId: order.id } });
          await tx.product.update({ where: { id: l.item.productId }, data: { soldCount: { increment: l.quantity } } });
        }

        if (coupon && totals.discountMinor > 0) {
          const used = await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" + 1 WHERE "id" = ${coupon.id} AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")`;
          if (used === 0) throw new OrderError("COUPON", "This coupon has just been fully used.");
        }

        await tx.cartItem.deleteMany({ where: { cartId: args.cartId } });
        return order.orderNumber;
      });
      later(() => notifyOrderPlaced(orderNumber)); // email goes out after the customer has their confirmation
      return { ok: true, orderNumber };
    } catch (e) {
      if (e instanceof OrderError) return { ok: false, code: e.code, message: e.message };
      if ((e as { code?: string }).code === "P2002") {
        // The same transaction ID was submitted at the same moment by another order.
        if (JSON.stringify((e as { meta?: unknown }).meta ?? {}).includes("transactionId")) {
          return { ok: false, code: "PAYMENT", message: "This transaction ID has already been used on another order. Check the ID in your payment message." };
        }
        if (attempt < 2) continue; // order number collision: try again with a new number
      }
      console.error("placeOrder failed", e);
      return { ok: false, code: "UNKNOWN", message: "Something went wrong while placing your order. Please try again." };
    }
  }
  return { ok: false, code: "UNKNOWN", message: "Something went wrong while placing your order. Please try again." };
}
