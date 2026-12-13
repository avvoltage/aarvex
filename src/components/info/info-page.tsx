import type { ReactNode } from "react";

export function InfoPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="container max-w-3xl py-12">
      <h1 className="text-[clamp(30px,4vw,44px)] font-extrabold">{title}</h1>
      {intro && <p className="mb-8 mt-3 text-lg text-muted">{intro}</p>}
      <div className="grid gap-9">{children}</div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-2xl font-bold">{title}</h2>
      <div className="grid gap-3 text-[16px] leading-relaxed text-muted [&_b]:font-semibold [&_b]:text-foreground [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_a]:text-accent [&_a]:underline">{children}</div>
    </section>
  );
}
