"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteAddressAction, setDefaultAddressAction } from "@/modules/account/actions";
import { AddressForm, type AddressValues } from "./address-form";

type Item = AddressValues & { id: string; isDefault: boolean };
const blank: AddressValues = { label: "", fullName: "", phone: "", district: "", area: "", line1: "", postalCode: "" };

export function AddressManager({ addresses, canAdd }: { addresses: Item[]; canAdd: boolean }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);

  return (
    <div className="grid gap-4">
      {addresses.map((a) => editing === a.id ? (
        <AddressForm key={a.id} initial={a} onDone={() => setEditing(null)} />
      ) : (
        <section key={a.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-surface p-5">
          <div>
            <h2 className="font-sans text-base font-semibold tracking-normal">{a.label} {a.isDefault && <span className="ml-1 rounded-full bg-success/15 px-2 py-0.5 text-xs text-success">Default</span>}</h2>
            <p className="mt-1 text-[15px] text-muted">{a.fullName} · {a.phone}</p>
            <p className="text-[15px] text-muted">{a.line1}, {a.area}, {a.district}{a.postalCode && ` ${a.postalCode}`}</p>
          </div>
          <div className="flex items-center gap-3 text-sm font-semibold">
            <button className="text-accent" onClick={() => setEditing(a.id)}>Edit</button>
            {!a.isDefault && <form action={setDefaultAddressAction}><input type="hidden" name="id" value={a.id} /><button className="text-accent">Make default</button></form>}
            <form action={deleteAddressAction}><input type="hidden" name="id" value={a.id} /><button className="text-muted hover:text-danger">Delete</button></form>
          </div>
        </section>
      ))}
      {!addresses.length && editing !== "new" && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted">No saved addresses yet.</p>}
      {editing === "new" ? <AddressForm initial={blank} onDone={() => setEditing(null)} /> : canAdd && <div><Button size="sm" onClick={() => setEditing("new")}>Add address</Button></div>}
    </div>
  );
}
