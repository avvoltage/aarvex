"use client";

import { useFormSubmit } from "@/lib/use-form-submit";
import { Button } from "@/components/ui/button";
import { resubmitPaymentAction } from "@/modules/payments/actions";

const input = "h-10 w-full rounded-[10px] border border-border bg-background px-3 text-sm outline-none focus:border-accent aria-[invalid=true]:border-danger";

export function PaymentResubmitForm({ orderId }: { orderId: string }) {
  const { state, pending, onSubmit } = useFormSubmit(resubmitPaymentAction);
  if (state?.ok) return <p role="status" className="text-sm text-success">{state.message}</p>;
  return (
    <form onSubmit={onSubmit} className="mt-3 grid gap-2.5 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
      <input type="hidden" name="orderId" value={orderId} />
      <div><input name="senderNumber" placeholder="Number you paid from" aria-label="Number you paid from" aria-invalid={!!state?.errors?.senderNumber} className={input} /></div>
      <div><input name="transactionId" placeholder="Correct transaction ID" aria-label="Transaction ID" autoCapitalize="characters" aria-invalid={!!state?.errors?.transactionId} className={input} /></div>
      <Button type="submit" size="sm" disabled={pending}>{pending ? "Sending…" : "Send"}</Button>
      {state?.message && <p role="alert" className="text-[13px] text-danger sm:col-span-3">{state.message}</p>}
    </form>
  );
}
