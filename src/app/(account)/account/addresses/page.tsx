import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AddressManager } from "@/components/account/address-manager";
import { db } from "@/lib/db";
import { MAX_ADDRESSES } from "@/modules/account/schemas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Saved addresses", robots: { index: false } };

export default async function AddressesPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  const rows = await db.address.findMany({ where: { userId: session.user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
  return (
    <main className="container max-w-3xl py-10">
      <h1 className="mb-6 text-3xl font-extrabold">Saved addresses</h1>
      <AddressManager
        canAdd={rows.length < MAX_ADDRESSES}
        addresses={rows.map((a) => ({ id: a.id, label: a.label, fullName: a.fullName, phone: a.phone, district: a.district, area: a.area, line1: a.line1, postalCode: a.postalCode ?? "", isDefault: a.isDefault }))}
      />
    </main>
  );
}
