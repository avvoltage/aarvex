"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { COUPON_COOKIE, MAX_PER_LINE, cookieOptions, ensureCart, getCouponRule } from "./cart";

const id = z.string().min(1).max(40);
const qty = z.coerce.number().int().min(0).max(MAX_PER_LINE);

export type CartActionResult = { ok: boolean; message: string };

async function availableFor(productId: string) {
  const p = await db.product.findFirst({ where: { id: productId, status: "PUBLISHED" }, include: { inventory: true } });
  if (!p) return null;
  return { name: p.name, available: p.inventory ? Math.max(0, p.inventory.available - p.inventory.reserved) : 0 };
}

/** Adds to the cart, never beyond what's in stock or the per-product limit. */
export async function addToCartAction(productId: string, quantity = 1): Promise<CartActionResult> {
  const limited = await rateLimited("cart");
  if (limited) return { ok: false, message: limited };
  const parsed = z.object({ productId: id, quantity: qty.min(1) }).safeParse({ productId, quantity });
  if (!parsed.success) return { ok: false, message: "Couldn’t add this item." };
  const product = await availableFor(parsed.data.productId);
  if (!product) return { ok: false, message: "This product isn’t available." };
  if (product.available < 1) return { ok: false, message: "This product is out of stock." };

  const cart = await ensureCart();
  const existing = await db.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId: parsed.data.productId } } });
  const limit = Math.min(product.available, MAX_PER_LINE);
  const next = Math.min((existing?.quantity ?? 0) + parsed.data.quantity, limit);
  await db.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId: parsed.data.productId } },
    update: { quantity: next },
    create: { cartId: cart.id, productId: parsed.data.productId, quantity: next },
  });
  revalidatePath("/cart");
  return { ok: true, message: next < (existing?.quantity ?? 0) + parsed.data.quantity ? `Added. Only ${limit} available.` : "Added to cart." };
}

export async function setQuantityAction(formData: FormData) {
  const parsed = z.object({ productId: id, quantity: qty }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const cart = await ensureCart();
  if (parsed.data.quantity === 0) {
    await db.cartItem.deleteMany({ where: { cartId: cart.id, productId: parsed.data.productId } });
  } else {
    const product = await availableFor(parsed.data.productId);
    if (!product) return;
    await db.cartItem.updateMany({
      where: { cartId: cart.id, productId: parsed.data.productId },
      data: { quantity: Math.max(1, Math.min(parsed.data.quantity, product.available, MAX_PER_LINE)) },
    });
  }
  revalidatePath("/cart");
}

export async function removeItemAction(formData: FormData) {
  const parsed = id.safeParse(formData.get("productId"));
  if (!parsed.success) return;
  const cart = await ensureCart();
  await db.cartItem.deleteMany({ where: { cartId: cart.id, productId: parsed.data } });
  revalidatePath("/cart");
}

/** Remembers a coupon code if it exists. Whether it applies to this cart is checked on every total. */
export async function applyCouponAction(_prev: CartActionResult | undefined, formData: FormData): Promise<CartActionResult> {
  const limited = await rateLimited("coupon");
  if (limited) return { ok: false, message: limited };
  const code = z.string().trim().min(1).max(40).safeParse(formData.get("code"));
  if (!code.success) return { ok: false, message: "Enter a coupon code." };
  if (!(await getCouponRule(code.data))) return { ok: false, message: "This coupon code isn’t valid." };
  (await cookies()).set(COUPON_COOKIE, code.data.toUpperCase(), { ...cookieOptions, maxAge: 60 * 60 * 24 });
  revalidatePath("/cart");
  return { ok: true, message: "Coupon added." };
}

export async function removeCouponAction() {
  (await cookies()).delete(COUPON_COOKIE);
  revalidatePath("/cart");
}
