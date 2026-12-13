"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { addToCartAction, type CartActionResult } from "@/modules/cart/actions";
import { cn } from "@/lib/utils";

interface Props {
  productId: string;
  inStock: boolean;
  /** "circle" is the small outlined + button used on cards and the hero. */
  variant?: "button" | "circle";
  size?: "sm" | "default";
  /** Text beside the circle, for example "Add to cart". */
  label?: string;
  className?: string;
}

export function AddToCartButton({ productId, inStock, variant = "button", size = "sm", label, className }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<CartActionResult | null>(null);
  const add = () => start(async () => { setResult(await addToCartAction(productId, 1)); router.refresh(); });

  const status = (
    <p role="status" className="min-h-5 pt-1 text-[13px] text-muted">
      {result && <span className={result.ok ? "text-success" : "text-danger"}>{result.message}{result.ok && <> <Link href="/cart" className="underline">View cart</Link></>}</span>}
    </p>
  );

  if (variant === "circle") {
    return (
      <div className={className}>
        <button
          type="button" onClick={add} disabled={!inStock || pending} aria-label={label ?? "Add to cart"}
          className="group/add inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full border border-accent/70 text-accent transition group-hover/add:bg-accent group-hover/add:text-accent-foreground group-disabled/add:border-border group-disabled/add:text-muted">
            <Plus className="h-4 w-4" aria-hidden />
          </span>
          {label && <span>{!inStock ? "Out of stock" : pending ? "Adding…" : label}</span>}
        </button>
        {status}
      </div>
    );
  }

  return (
    <div className={cn("mt-auto", className)}>
      <Button size={size} className="w-full" disabled={!inStock || pending} onClick={add}>
        {!inStock ? "Out of stock" : pending ? "Adding…" : "Add to cart"}
      </Button>
      {status}
    </div>
  );
}
