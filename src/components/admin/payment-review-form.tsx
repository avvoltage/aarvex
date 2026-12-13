"use client";

import { useActionState } from "react";
import { adminInput } from "@/components/admin/action-form";
import { Button } from "@/components/ui/button";
import { reviewPaymentAction } from "@/modules/payments/actions";

/** Verify / reject a waiting payment, or mark a verified payment as refunded. */
export function PaymentReviewForm({ paymentId, mode }: { paymentId: string; mode: "review" | "refund" }) {
  const [state, action, pending] = useActionState(reviewPaymentAction, undefined);
  return (
    <form action={action} className="mt-3">
      <input type="hidden" name="paymentId" value={paymentId} />
      <div className="flex flex-wrap items-center gap-2">
        {mode === "review" && <Button type="submit" name="decision" value="VERIFY" size="sm" disabled={pending}>Verify payment</Button>}
        <input name="reason" placeholder={mode === "review" ? "Reason (needed to reject)" : "Refund note (e.g. sent via bKash)"} aria-label="Reason" maxLength={200} className={`${adminInput} min-w-[200px] flex-1`} />
        <Button type="submit" name="decision" value={mode === "review" ? "REJECT" : "REFUND"} variant="secondary" size="sm" disabled={pending}>{mode === "review" ? "Reject" : "Mark refunded"}</Button>
      </div>
      <p role="status" className={`min-h-5 pt-1 text-[13px] ${state?.ok ? "text-success" : "text-danger"}`}>{state?.message}</p>
    </form>
  );
}
