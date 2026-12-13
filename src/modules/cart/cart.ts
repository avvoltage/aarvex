import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { toMinor } from "@/lib/money";
import { calculateTotals, type CouponRule } from "@/modules/orders/pricing";

export const CART_COOKIE = "aarvex_cart";
export const COUPON_COOKIE = "aarvex_coupon";
export const MAX_PER_LINE = 10;

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  imageUrl?: string;
  unitPriceMinor: number;
  quantity: number; // already limited to what's in stock
  available: number;
  adjusted: boolean; // true when the saved quantity was reduced because stock is lower
}

const lineInclude = {
  product: { include: { brand: true, images: { orderBy: { sortOrder: "asc" as const }, take: 1 }, inventory: true } },
};

/** Cart contents for display. Merges a guest cart with the signed-in customer's cart in memory (read only). */
export async function getCartLines(): Promise<CartLine[]> {
  const session = await auth();
  const sid = (await cookies()).get(CART_COOKIE)?.value;
  const owners = [session?.user?.id && { userId: session.user.id }, sid && { sessionId: sid }].filter(Boolean) as object[];
  if (!owners.length) return [];

  const carts = await db.cart.findMany({ where: { OR: owners }, include: { items: { include: lineInclude } } });
  const byProduct = new Map<string, CartLine>();
  for (const item of carts.flatMap((c) => c.items)) {
    const p = item.product;
    if (p.status !== "PUBLISHED") continue;
    const available = p.inventory ? Math.max(0, p.inventory.available - p.inventory.reserved) : 0;
    const wanted = (byProduct.get(p.id)?.quantity ?? 0) + item.quantity;
    const quantity = Math.min(wanted, available, MAX_PER_LINE);
    byProduct.set(p.id, {
      productId: p.id, slug: p.slug, name: p.name, brand: p.brand.name, imageUrl: p.images[0]?.url,
      unitPriceMinor: toMinor(p.price), quantity, available, adjusted: quantity < wanted,
    });
  }
  return [...byProduct.values()];
}

export async function getCartCount(): Promise<number> {
  const lines = await getCartLines();
  return lines.reduce((n, l) => n + l.quantity, 0);
}

/**
 * The cart to change. Creates it if needed and, after sign-in, merges the guest cart into the customer's cart.
 * Only call from server actions or route handlers, because it sets and deletes cookies.
 */
export async function ensureCart() {
  const session = await auth();
  const jar = await cookies();
  let sid = jar.get(CART_COOKIE)?.value;

  if (session?.user?.id) {
    const userId = session.user.id;
    const cart = (await db.cart.findFirst({ where: { userId } })) ?? (await db.cart.create({ data: { userId } }));
    if (sid) {
      const guest = await db.cart.findUnique({ where: { sessionId: sid }, include: { items: true } });
      if (guest && guest.id !== cart.id) {
        await db.$transaction(async (tx) => {
          for (const it of guest.items) {
            await tx.cartItem.upsert({
              where: { cartId_productId: { cartId: cart.id, productId: it.productId } },
              update: { quantity: { increment: it.quantity } },
              create: { cartId: cart.id, productId: it.productId, quantity: it.quantity },
            });
          }
          await tx.cart.delete({ where: { id: guest.id } });
        });
      }
      jar.delete(CART_COOKIE);
    }
    return cart;
  }

  if (!sid) {
    sid = randomBytes(16).toString("hex");
    jar.set(CART_COOKIE, sid, cookieOptions);
  }
  return db.cart.upsert({ where: { sessionId: sid }, update: {}, create: { sessionId: sid } });
}

export async function getCouponRule(code: string | undefined) {
  if (!code) return null;
  const c = await db.coupon.findUnique({ where: { code: code.toUpperCase() } });
  if (!c) return null;
  const rule: CouponRule = {
    type: c.type, value: c.type === "PERCENT" ? Number(c.value) : toMinor(c.value),
    minSubtotalMinor: c.minSubtotal ? toMinor(c.minSubtotal) : null,
    maxDiscountMinor: c.maxDiscount ? toMinor(c.maxDiscount) : null,
    usageLimit: c.usageLimit, usedCount: c.usedCount, startsAt: c.startsAt, expiresAt: c.expiresAt, isActive: c.isActive,
  };
  return { id: c.id, code: c.code, rule };
}

export async function getDeliveryRules() {
  const rows = await db.deliveryRule.findMany();
  return Object.fromEntries(
    rows.map((r) => [r.zone, { feeMinor: toMinor(r.fee), freeOverMinor: r.freeOver ? toMinor(r.freeOver) : null, minDays: r.minDays, maxDays: r.maxDays }]),
  ) as Record<"INSIDE_DHAKA" | "OUTSIDE_DHAKA", { feeMinor: number; freeOverMinor: number | null; minDays: number; maxDays: number }>;
}

/** Lines plus totals for the cart page, with an inside-Dhaka delivery estimate. */
export async function getCartSummary() {
  const [lines, rules, couponCode] = await Promise.all([getCartLines(), getDeliveryRules(), cookies().then((j) => j.get(COUPON_COOKIE)?.value)]);
  const coupon = await getCouponRule(couponCode);
  const totals = calculateTotals({ lines, coupon: coupon?.rule, rule: rules.INSIDE_DHAKA });
  return { lines, rules, coupon: coupon ? { code: coupon.code } : null, totals };
}
