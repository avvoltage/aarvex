"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";

const id = z.string().min(1).max(40);
export type WishlistResult = { ok: boolean; wished?: boolean; needsSignIn?: boolean; message?: string };

/** Adds the product to the wishlist, or removes it if it's already there. Requires sign-in. */
export async function toggleWishlistAction(productId: string): Promise<WishlistResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, needsSignIn: true, message: "Sign in to save products." };
  const parsed = id.safeParse(productId);
  if (!parsed.success) return { ok: false, message: "Couldn’t update your wishlist." };
  const userId = session.user.id;

  const existing = await db.wishlistItem.findUnique({ where: { userId_productId: { userId, productId: parsed.data } } });
  if (existing) {
    await db.wishlistItem.delete({ where: { id: existing.id } });
  } else {
    const product = await db.product.findFirst({ where: { id: parsed.data, status: "PUBLISHED" }, select: { id: true } });
    if (!product) return { ok: false, message: "This product isn’t available." };
    await db.wishlistItem.upsert({ where: { userId_productId: { userId, productId: parsed.data } }, update: {}, create: { userId, productId: parsed.data } });
  }
  revalidatePath("/account/wishlist");
  return { ok: true, wished: !existing };
}
