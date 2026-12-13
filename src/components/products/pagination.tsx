import Link from "next/link";
import { buildQuery, type ListParams } from "@/modules/products/schemas";
import { cn } from "@/lib/utils";

export function Pagination({ params, pages, basePath }: { params: ListParams; pages: number; basePath: string }) {
  if (pages <= 1) return null;
  const href = (n: number) => `${basePath}${buildQuery(params, { page: n > 1 ? String(n) : undefined })}`;
  const link = "grid h-10 min-w-10 place-items-center rounded-xl border border-border px-3 text-sm font-semibold hover:border-muted";

  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
      {params.page > 1 && <Link href={href(params.page - 1)} rel="prev" className={link}>Previous</Link>}
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <Link key={n} href={href(n)} aria-current={n === params.page ? "page" : undefined}
          className={cn(link, n === params.page && "border-accent bg-accent text-accent-foreground hover:border-accent")}>
          {n}
        </Link>
      ))}
      {params.page < pages && <Link href={href(params.page + 1)} rel="next" className={link}>Next</Link>}
    </nav>
  );
}
