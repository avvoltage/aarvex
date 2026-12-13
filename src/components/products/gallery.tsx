"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function Gallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  const [active, setActive] = useState(0);
  if (!images.length) {
    return <div className="grid aspect-square place-items-center rounded-3xl border border-border bg-surface text-muted">No image yet</div>;
  }
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-border bg-surface">
        <Image src={images[active].url} alt={images[active].alt ?? name} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-contain p-6" />
      </div>
      {images.length > 1 && (
        <div className="mt-2.5 grid grid-cols-4 gap-2.5">
          {images.map((img, i) => (
            <button key={img.url} type="button" aria-label={`Show image ${i + 1}`} aria-pressed={i === active} onClick={() => setActive(i)}
              className={cn("relative aspect-square overflow-hidden rounded-xl border bg-surface", i === active ? "border-accent" : "border-border")}>
              <Image src={img.url} alt="" fill sizes="120px" className="object-contain p-2" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
