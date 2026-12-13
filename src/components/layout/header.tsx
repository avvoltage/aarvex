"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { NAV_LINKS } from "@/constants/site";

const iconBtn = "relative grid h-10 w-10 place-items-center rounded-full border border-transparent text-foreground transition hover:border-border hover:bg-elevated";

export function Header({ cartCount = 0 }: { cartCount?: number }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container flex h-[68px] items-center gap-8">
        <Logo priority className="h-8 sm:h-10" />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex gap-7 text-[13px] font-medium tracking-wide text-muted">
            {NAV_LINKS.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="transition hover:text-foreground">{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <form action="/search" className="mr-2 hidden h-10 w-52 items-center gap-2 rounded-full border border-border bg-surface px-3.5 focus-within:border-accent xl:flex">
            <Search className="h-4 w-4 text-muted" aria-hidden />
            <input name="q" type="search" placeholder="Search gadgets" aria-label="Search products" className="w-full bg-transparent text-sm outline-none placeholder:text-muted" />
          </form>
          <Link href="/search" aria-label="Search" className={`${iconBtn} xl:hidden`}><Search className="h-[18px] w-[18px]" /></Link>
          <Link href="/account" aria-label="Account" className={iconBtn}><User className="h-[18px] w-[18px]" /></Link>
          <Link href="/account/wishlist" aria-label="Wishlist" className={`${iconBtn} hidden sm:grid`}><Heart className="h-[18px] w-[18px]" /></Link>
          <Link href="/cart" aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`} className={iconBtn}>
            <ShoppingCart className="h-[18px] w-[18px]" />
            {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-foreground">{cartCount}</span>}
          </Link>
          <button
            type="button" className={`${iconBtn} lg:hidden`} aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-border bg-surface lg:hidden">
          <ul className="container py-1">
            {NAV_LINKS.map((l) => (
              <li key={l.label} className="border-b border-border last:border-0">
                <Link href={l.href} onClick={() => setOpen(false)} className="block py-3.5 text-sm font-medium tracking-wide text-muted hover:text-foreground">{l.label}</Link>
              </li>
            ))}
            <li><Link href="/account/wishlist" onClick={() => setOpen(false)} className="block py-3.5 text-sm font-medium tracking-wide text-muted hover:text-foreground">Wishlist</Link></li>
          </ul>
        </div>
      )}
    </header>
  );
}
