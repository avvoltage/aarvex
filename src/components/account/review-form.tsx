"use client";

import { useState } from "react";
import { useFormSubmit } from "@/lib/use-form-submit";
import { Button } from "@/components/ui/button";
import { submitReviewAction } from "@/modules/reviews/actions";
import { cn } from "@/lib/utils";

const input = "w-full rounded-[10px] border border-border bg-background px-3 outline-none focus:border-accent aria-[invalid=true]:border-danger";

export function ReviewForm({ orderItemId }: { orderItemId: string }) {
  const { state, pending, onSubmit } = useFormSubmit(submitReviewAction);
  const [rating, setRating] = useState(0);
  const e = state?.errors ?? {};

  if (state?.ok) return <p role="status" className="text-success">{state.message}</p>;
  return (
    <form onSubmit={onSubmit} noValidate className="mt-3 grid gap-3">
      <input type="hidden" name="orderItemId" value={orderItemId} />
      <input type="hidden" name="rating" value={rating || ""} />
      <div>
        <div role="radiogroup" aria-label="Star rating" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} onClick={() => setRating(n)}
              className={cn("text-3xl leading-none", n <= rating ? "text-accent" : "text-border")}>★</button>
          ))}
        </div>
        {e.rating && <p role="alert" className="text-[13px] text-danger">{e.rating}</p>}
      </div>
      <div>
        <input name="title" placeholder="Review title" aria-label="Review title" maxLength={80} aria-invalid={!!e.title} className={`${input} h-11`} />
        {e.title && <p role="alert" className="mt-1 text-[13px] text-danger">{e.title}</p>}
      </div>
      <div>
        <textarea name="body" rows={4} placeholder="What did you think of it?" aria-label="Your feedback" maxLength={1000} aria-invalid={!!e.body} className={`${input} py-2.5`} />
        {e.body && <p role="alert" className="mt-1 text-[13px] text-danger">{e.body}</p>}
      </div>
      {state?.message && !state.errors && <p role="alert" className="text-sm text-danger">{state.message}</p>}
      <div><Button type="submit" size="sm" disabled={pending}>{pending ? "Submitting…" : "Submit review"}</Button></div>
    </form>
  );
}
