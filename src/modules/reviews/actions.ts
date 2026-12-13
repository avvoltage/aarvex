"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { authorize } from "@/modules/auth/admin";
import { logAudit } from "@/modules/auth/audit";
import { recomputeProductRating } from "./rating";
import { reviewSchema, type ReviewFormState } from "./schemas";

/** Saves a review only for a purchase that belongs to the signed-in customer, was delivered, and hasn't been reviewed. */
export async function submitReviewAction(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Sign in to write a review." };
  const limited = await rateLimited("review", session.user.id);
  if (limited) return { ok: false, message: limited };
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const { orderItemId, rating, title, body } = parsed.data;
  const userId = session.user.id;

  try {
    const message = await db.$transaction(async (tx) => {
      const item = await tx.orderItem.findUnique({ where: { id: orderItemId }, include: { order: { select: { userId: true, status: true } }, review: { select: { id: true } } } });
      if (!item || item.order.userId !== userId) return "We couldn’t find that purchase.";
      if (item.order.status !== "DELIVERED") return "You can review a product once its order is delivered.";
      if (!item.productId) return "This product is no longer available to review.";
      if (item.review) return "You’ve already reviewed this purchase.";
      await tx.review.create({ data: { productId: item.productId, userId, orderItemId, rating, title, body } });
      await recomputeProductRating(tx, item.productId);
      return null;
    });
    if (message) return { ok: false, message };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, message: "You’ve already reviewed this purchase." };
    console.error("submitReviewAction failed", e);
    return { ok: false, message: "Couldn’t save your review. Please try again." };
  }
  revalidatePath("/account/reviews");
  revalidatePath("/products", "layout");
  return { ok: true, message: "Thanks, your review is published." };
}

const statusSchema = z.object({ reviewId: z.string().min(1).max(40), status: z.enum(["VISIBLE", "HIDDEN"]) });

/** Staff moderation. Hiding a review removes it from the product page and from the star average. */
export async function setReviewStatusAction(formData: FormData) {
  const actor = await authorize("reviews:moderate");
  if (!actor) return;
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await db.$transaction(async (tx) => {
    const r = await tx.review.update({ where: { id: parsed.data.reviewId }, data: { status: parsed.data.status }, select: { productId: true } });
    await recomputeProductRating(tx, r.productId);
    await logAudit(actor, { action: parsed.data.status === "HIDDEN" ? "review.hidden" : "review.restored", entityType: "Review", entityId: parsed.data.reviewId }, undefined, tx);
  });
  revalidatePath("/admin/reviews");
  revalidatePath("/products", "layout");
}
