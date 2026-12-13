"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { takaOf } from "@/lib/money";
import { placeOrderAction } from "@/modules/orders/actions";
import type { CheckoutState } from "@/modules/orders/schemas";
import { ACCOUNT_TYPE_LABEL, METHOD_LABEL, sendAction } from "@/modules/payments/methods";
import type { PaymentOption } from "@/modules/payments/queries";

type Zone = "INSIDE_DHAKA" | "OUTSIDE_DHAKA";
interface Props {
  /** Delivery fee per zone for the current cart, already worked out on the server. */
  fees: Record<Zone, number>;
  totalsByZone: Record<Zone, number>;
  eta: Record<Zone, string>;
  defaults: { name: string; email: string };
  signedIn: boolean;
  paymentOptions: PaymentOption[];
  addresses: { id: string; label: string; fullName: string; phone: string; district: string; area: string; line1: string; postalCode: string }[];
}

const field = "h-12 w-full rounded-[10px] border border-border bg-background px-3.5 outline-none focus:border-accent aria-[invalid=true]:border-danger";

function Field({ name, label, error, ...rest }: { name: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">{label}</label>
      <input id={name} name={name} aria-invalid={!!error} aria-describedby={error ? `${name}-err` : undefined} className={field} {...rest} />
      {error && <p id={`${name}-err`} className="mt-1 text-[13px] text-danger">{error}</p>}
    </div>
  );
}

export function CheckoutForm({ fees, totalsByZone, eta, defaults, signedIn, addresses, paymentOptions }: Props) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrderAction, undefined);
  const [zone, setZone] = useState<Zone>("INSIDE_DHAKA");
  const [method, setMethod] = useState<string>("CASH_ON_DELIVERY");
  const option = paymentOptions.find((o) => o.method === method);
  const [addrId, setAddrId] = useState(addresses[0]?.id ?? "");
  const addr = addresses.find((a) => a.id === addrId);
  const e = state?.errors ?? {};
  const box = "rounded-2xl border border-border bg-surface p-5";
  const opt = "flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background p-3.5 has-[:checked]:border-accent";

  return (
    <form action={action} noValidate className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
      <div className="grid gap-5">
        {state?.message && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-sm text-danger">{state.message}</p>}

        <section className={box}>
          <h2 className="mb-4 text-xl font-bold">Contact and address</h2>
          {addresses.length > 0 && (
            <label className="mb-4 block">
              <span className="mb-1.5 block text-sm font-medium">Use a saved address</span>
              <select value={addrId} onChange={(ev) => setAddrId(ev.target.value)} className={field}>
                {addresses.map((a) => <option key={a.id} value={a.id}>{a.label}: {a.line1}</option>)}
                <option value="">Enter a new address</option>
              </select>
            </label>
          )}
          <div key={addrId} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field name="customerName" label="Full name" autoComplete="name" defaultValue={addr?.fullName ?? defaults.name} error={e.customerName} /></div>
            <Field name="customerEmail" label="Email address" type="email" autoComplete="email" defaultValue={defaults.email} error={e.customerEmail} />
            <Field name="customerPhone" label="Phone number" type="tel" placeholder="01XXXXXXXXX" autoComplete="tel" defaultValue={addr?.phone} error={e.customerPhone} />
            <Field name="district" label="District" placeholder="Dhaka" autoComplete="address-level2" defaultValue={addr?.district} error={e.district} />
            <Field name="area" label="Area" placeholder="Mirpur 10" defaultValue={addr?.area} error={e.area} />
            <div className="sm:col-span-2"><Field name="addressLine" label="Complete address" placeholder="House, road, landmark" autoComplete="street-address" defaultValue={addr?.line1} error={e.addressLine} /></div>
            <Field name="postalCode" label="Postal code (optional)" inputMode="numeric" defaultValue={addr?.postalCode} />
            <div className="sm:col-span-2"><Field name="notes" label="Delivery instructions (optional)" /></div>
            {signedIn && !addr && (
              <label className="flex items-center gap-2.5 text-sm sm:col-span-2"><input type="checkbox" name="saveAddress" className="h-4 w-4 accent-accent" /> Save this address for next time</label>
            )}
          </div>
        </section>

        <section className={box}>
          <h2 className="mb-4 text-xl font-bold">Delivery area</h2>
          <div className="grid gap-2.5">
            {(["INSIDE_DHAKA", "OUTSIDE_DHAKA"] as const).map((z) => (
              <label key={z} className={opt}>
                <input type="radio" name="zone" value={z} checked={zone === z} onChange={() => setZone(z)} className="h-[18px] w-[18px] accent-accent" />
                <span className="flex-1">{z === "INSIDE_DHAKA" ? "Inside Dhaka" : "Outside Dhaka"}<small className="block text-[13px] text-muted">{eta[z]}</small></span>
                <b>{fees[z] ? formatPrice(takaOf(fees[z])) : "Free"}</b>
              </label>
            ))}
          </div>
          {e.zone && <p className="mt-1 text-[13px] text-danger">{e.zone}</p>}
        </section>

        <section className={box}>
          <h2 className="mb-4 text-xl font-bold">Payment method</h2>
          <div className="grid gap-2.5">
            <label className={opt}>
              <input type="radio" name="paymentMethod" value="CASH_ON_DELIVERY" checked={method === "CASH_ON_DELIVERY"} onChange={() => setMethod("CASH_ON_DELIVERY")} className="h-[18px] w-[18px] accent-accent" />
              <span className="flex-1">Cash on Delivery<small className="block text-[13px] text-muted">Pay when your order arrives</small></span>
            </label>
            {paymentOptions.map((o) => (
              <label key={o.method} className={opt}>
                <input type="radio" name="paymentMethod" value={o.method} checked={method === o.method} onChange={() => setMethod(o.method)} className="h-[18px] w-[18px] accent-accent" />
                <span className="flex-1">{METHOD_LABEL[o.method]}<small className="block text-[13px] text-muted">Send money from your {METHOD_LABEL[o.method]} account, then enter the transaction ID</small></span>
              </label>
            ))}
          </div>
          {option && (
            <div className="mt-4 rounded-xl border border-accent/40 bg-background p-4">
              <ol className="list-decimal space-y-1.5 pl-5 text-[15px] text-muted">
                <li>Open your {METHOD_LABEL[option.method]} app and choose <b className="text-foreground">{sendAction(option.accountType)}</b>.</li>
                <li>Send exactly <b className="text-foreground">{formatPrice(takaOf(totalsByZone[zone]))}</b> to <b className="select-all text-lg text-foreground">{option.number}</b> ({ACCOUNT_TYPE_LABEL[option.accountType]}{option.label ? `, ${option.label}` : ""}).</li>
                <li>Enter the number you paid from and the transaction ID (TrxID) from the confirmation message.</li>
              </ol>
              {option.instructions && <p className="mt-2 text-[13px] text-muted">{option.instructions}</p>}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field name="senderNumber" label={`Your ${METHOD_LABEL[option.method]} number`} type="tel" placeholder="01XXXXXXXXX" error={e.senderNumber} />
                <Field name="transactionId" label="Transaction ID (TrxID)" placeholder="e.g. 8N7A6D5EE4" autoCapitalize="characters" error={e.transactionId} />
              </div>
              <p className="mt-3 text-[13px] text-muted">We check every payment by hand against our account, so confirmation can take a little while. Your order is held for you meanwhile.</p>
            </div>
          )}
          {e.paymentMethod && <p className="mt-1 text-[13px] text-danger">{e.paymentMethod}</p>}
        </section>
      </div>

      <aside className={`${box} lg:sticky lg:top-24`}>
        <h2 className="mb-3 text-xl font-bold">Order total</h2>
        <div className="flex justify-between border-b border-border pb-3 text-[15px] text-muted"><span>Delivery</span><b className="font-medium text-foreground">{fees[zone] ? formatPrice(takaOf(fees[zone])) : "Free"}</b></div>
        <div className="mt-3 flex justify-between text-lg font-semibold"><span>Total</span><b className="font-heading text-[22px] font-extrabold">{formatPrice(takaOf(totalsByZone[zone]))}</b></div>
        <p className="mt-2 text-[13px] text-muted">We recheck prices and stock when you place the order.</p>
        <Button type="submit" className="mt-4 w-full" disabled={pending}>{pending ? "Placing order…" : "Place order"}</Button>
      </aside>
    </form>
  );
}
