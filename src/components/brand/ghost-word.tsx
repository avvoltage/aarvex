import { cn } from "@/lib/utils";

/** A huge, faint word behind a panel's content. Pure decoration, hidden from screen readers. */
export function GhostWord({ children, className }: { children: string; className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute select-none whitespace-nowrap font-heading font-extrabold uppercase leading-none tracking-tight text-foreground/[0.045]", className)}>
      {children}
    </span>
  );
}
