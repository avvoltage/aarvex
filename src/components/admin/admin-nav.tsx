"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AdminNav({ items }: { items: { href: string; label: string; badge?: number }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin sections" className="flex gap-1.5 overflow-x-auto lg:grid">
      {items.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={cn("flex items-center justify-between gap-2 whitespace-nowrap rounded-[10px] border border-border px-3 py-2.5 font-medium text-muted hover:bg-elevated hover:text-foreground lg:border-0",
              active && "border-accent bg-elevated text-foreground lg:shadow-[inset_3px_0_0_#9381FF]")}>
            {i.label}
            {!!i.badge && <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-foreground">{i.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
