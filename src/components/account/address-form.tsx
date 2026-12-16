"use client";

import { useFormSubmit } from "@/lib/use-form-submit";
import { Button } from "@/components/ui/button";
import { saveAddressAction } from "@/modules/account/actions";

export interface AddressValues { id?: string; label: string; fullName: string; phone: string; district: string; area: string; line1: string; postalCode: string }
const input = "h-11 w-full rounded-[10px] border border-border bg-background px-3 outline-none focus:border-accent aria-[invalid=true]:border-danger";

function F({ name, label, error, ...rest }: { name: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input name={name} aria-invalid={!!error} className={input} {...rest} />
      {error && <span role="alert" className="mt-1 block text-[13px] text-danger">{error}</span>}
    </label>
  );
}

export function AddressForm({ initial, onDone }: { initial: AddressValues; onDone?: () => void }) {
  const { state, pending, onSubmit } = useFormSubmit(saveAddressAction);
  const e = state?.errors ?? {};
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {state?.message && <p role="status" className={`text-sm sm:col-span-2 ${state.ok ? "text-success" : "text-danger"}`}>{state.message}</p>}
      <F name="label" label="Label" placeholder="Home" defaultValue={initial.label} error={e.label} />
      <F name="fullName" label="Recipient name" autoComplete="name" defaultValue={initial.fullName} error={e.fullName} />
      <F name="phone" label="Phone number" type="tel" placeholder="01XXXXXXXXX" defaultValue={initial.phone} error={e.phone} />
      <F name="postalCode" label="Postal code (optional)" inputMode="numeric" defaultValue={initial.postalCode} />
      <F name="district" label="District" defaultValue={initial.district} error={e.district} />
      <F name="area" label="Area" defaultValue={initial.area} error={e.area} />
      <div className="sm:col-span-2"><F name="line1" label="Complete address" placeholder="House, road, landmark" defaultValue={initial.line1} error={e.line1} /></div>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save address"}</Button>
        {onDone && <Button type="button" variant="secondary" size="sm" onClick={onDone}>{state?.ok ? "Close" : "Cancel"}</Button>}
      </div>
    </form>
  );
}
