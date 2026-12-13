"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { MAX_ADDRESSES, addressSchema, type AddressFormState } from "./schemas";

async function userId() {
  return (await auth())?.user?.id ?? null;
}

export async function saveAddressAction(_prev: AddressFormState, formData: FormData): Promise<AddressFormState> {
  const uid = await userId();
  if (!uid) return { ok: false, message: "Sign in to save addresses." };
  const limited = await rateLimited("address", uid);
  if (limited) return { ok: false, message: limited };
  const parsed = addressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const { id, ...data } = parsed.data;

  try {
    await db.$transaction(async (tx) => {
      if (id) {
        // userId in the filter so nobody can edit another customer's address by guessing an id
        await tx.address.updateMany({ where: { id, userId: uid }, data });
        return;
      }
      const count = await tx.address.count({ where: { userId: uid } });
      if (count >= MAX_ADDRESSES) throw new Error("LIMIT");
      await tx.address.create({ data: { ...data, userId: uid, isDefault: count === 0 } });
    });
  } catch (e) {
    if ((e as Error).message === "LIMIT") return { ok: false, message: `You can save up to ${MAX_ADDRESSES} addresses. Delete one first.` };
    throw e;
  }

  revalidatePath("/account/addresses");
  return { ok: true, message: "Address saved." };
}

export async function setDefaultAddressAction(formData: FormData) {
  const uid = await userId();
  const id = z.string().min(1).max(40).safeParse(formData.get("id"));
  if (!uid || !id.success) return;
  await db.$transaction([
    db.address.updateMany({ where: { userId: uid }, data: { isDefault: false } }),
    db.address.updateMany({ where: { id: id.data, userId: uid }, data: { isDefault: true } }),
  ]);
  revalidatePath("/account/addresses");
}

export async function deleteAddressAction(formData: FormData) {
  const uid = await userId();
  const id = z.string().min(1).max(40).safeParse(formData.get("id"));
  if (!uid || !id.success) return;
  await db.$transaction(async (tx) => {
    const removed = await tx.address.findFirst({ where: { id: id.data, userId: uid } });
    if (!removed) return;
    await tx.address.delete({ where: { id: removed.id } });
    if (removed.isDefault) {
      const next = await tx.address.findFirst({ where: { userId: uid }, orderBy: { createdAt: "desc" } });
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
  revalidatePath("/account/addresses");
}
