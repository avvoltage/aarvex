"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleWishlistAction } from "@/modules/wishlist/actions";
import { cn } from "@/lib/utils";

export function WishlistButton({ productId, name, initial, className }: { productId: string; name: string; initial: boolean; className?: string }) {
  const router = useRouter();
  const [wished, setWished] = useState(initial);
  const [pending, start] = useTransition();

  return (
    <button
      type="button" aria-pressed={wished} disabled={pending}
      aria-label={wished ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
      className={cn("grid h-10 w-10 place-items-center rounded-full hover:bg-elevated disabled:opacity-60", className)}
      onClick={() => start(async () => {
        const r = await toggleWishlistAction(productId);
        if (r.needsSignIn) return router.push("/sign-in");
        if (r.ok) { setWished(!!r.wished); router.refresh(); }
      })}
    >
      <Heart className={cn("h-5 w-5", wished && "fill-accent text-accent")} />
    </button>
  );
}
