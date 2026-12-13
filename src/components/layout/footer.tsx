import Link from "next/link";
import { FOOTER_LINKS, SITE } from "@/constants/site";
import { Logo } from "@/components/layout/logo";

export function Footer() {
  return (
    <footer className="mt-10 border-t border-border bg-surface pb-8 pt-12">
      <div className="container">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Logo className="h-11" />
            <p className="mt-2.5 max-w-[34ch] text-muted">{SITE.description} Discover. Connect. Experience.</p>
          </div>
          {Object.entries(FOOTER_LINKS).map(([title, links]) => (
            <div key={title}>
              <h3 className="mb-3 text-[15px] font-bold">{title}</h3>
              <ul className="grid gap-2 text-muted">
                {links.map((l) => (
                  <li key={l.label}><Link href={l.href} className="hover:text-foreground">{l.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-9 flex flex-wrap justify-between gap-3 border-t border-border pt-5 text-sm text-muted">
          <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span>
          <span>{SITE.tagline.toLowerCase().replace(/^./, (c) => c.toUpperCase())}</span>
        </div>
      </div>
    </footer>
  );
}
