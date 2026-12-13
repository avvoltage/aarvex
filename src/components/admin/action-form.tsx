"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { AdminFormState } from "@/modules/admin/schemas";

type Action = (prev: AdminFormState, formData: FormData) => Promise<AdminFormState>;

/** A small form that runs a server action and shows its result message. */
export function ActionForm({ action, children, submit, className }: { action: Action; children: React.ReactNode; submit: string; className?: string }) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form action={run} className={className}>
      <div className="flex flex-wrap items-end gap-2">
        {children}
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : submit}</Button>
      </div>
      <p role="status" className={`min-h-5 pt-1 text-[13px] ${state?.ok ? "text-success" : "text-danger"}`}>{state?.message}</p>
    </form>
  );
}

export const adminInput = "h-10 rounded-[10px] border border-border bg-background px-3 text-sm outline-none focus:border-accent";
