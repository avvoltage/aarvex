"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { COUPON_COOKIE, ensureCart } from "@/modules/cart/cart";
import { placeOrder } from "@/services/order-service";
import { rateLimited } from "@/lib/rate-limit";
import { checkoutSchema, type CheckoutInput, type CheckoutState } from "./schemas";

export async function placeOrderAction(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const limited = await rateLimited("checkout");
  if (limited) return { message: limited };
  const parsed = checkoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { errors: errors as NonNullable<CheckoutState>["errors"], message: "Please fix the highlighted fields." };
  }

  const session = await auth();
  const jar = await cookies();
  const cart = await ensureCart();
  const result = await placeOrder({
    input: parsed.data as CheckoutInput, cartId: cart.id, userId: session?.user?.id, couponCode: jar.get(COUPON_COOKIE)?.value,
  });
  if (!result.ok) return { message: result.message };

  jar.delete(COUPON_COOKIE);

  // Optionally keep this address for the customer's next order. A failure here must not affect the placed order.
  if (session?.user?.id && formData.get("saveAddress") === "on") {
    const userId = session.user.id;
    const d = parsed.data;
    try {
      const [count, same] = await Promise.all([
        db.address.count({ where: { userId } }),
        db.address.findFirst({ where: { userId, line1: d.addressLine, phone: d.customerPhone } }),
      ]);
      if (!same && count < 10) {
        await db.address.create({ data: { userId, label: "Delivery", fullName: d.customerName, phone: d.customerPhone, district: d.district, area: d.area, line1: d.addressLine, postalCode: d.postalCode, isDefault: count === 0 } });
      }
    } catch (e) {
      console.error("Saving the checkout address failed", e);
    }
  }
  redirect(`/order/${result.orderNumber}`);
}
