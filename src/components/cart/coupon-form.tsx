"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { applyCouponAction, removeCouponAction } from "@/modules/cart/actions";

export function CouponForm({ applied }: { applied: string | null }) {
  const [state, action, pending] = useActionState(applyCouponAction, undefined);

  if (applied) {
    return (
      <form action={removeCouponAction} className="flex items-center justify-between text-sm">
        <span className="text-muted">Coupon <b className="text-foreground">{applied}</b></span>
        <button type="submit" className="font-semibold text-accent">Remove</button>
      </form>
    );
  }
  return (
    <form action={action}>
      <div className="flex gap-2">
        <input name="code" placeholder="Coupon code" aria-label="Coupon code" className="h-10 min-w-0 flex-1 rounded-[10px] border border-border bg-background px-3 outline-none focus:border-accent" />
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>Apply</Button>
      </div>
      <p role="status" className={`min-h-5 pt-1 text-[13px] ${state?.ok ? "text-success" : "text-danger"}`}>{state?.message}</p>
    </form>
  );
}
