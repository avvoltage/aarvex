"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/reviews", label: "Reviews" },
];

export function AccountNav() {
  const path = usePathname();
  return (
    <nav aria-label="Account sections" className="container flex gap-2 overflow-x-auto pt-6">
      {ITEMS.map((i) => {
        const active = i.href === "/account" ? path === "/account" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={cn("whitespace-nowrap rounded-full border border-border px-4 py-1.5 text-sm font-semibold text-muted hover:text-foreground", active && "border-accent bg-accent text-accent-foreground hover:text-accent-foreground")}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
