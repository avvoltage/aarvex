import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

// The files live in /public. Sizes are the real image sizes, so the browser reserves the right space.
const FILES = {
  full: { src: "/logo.png", width: 800, height: 319 }, // purple mark + "Aarvex gadgets" wordmark (white text: for dark backgrounds)
  mark: { src: "/logo-mark.png", width: 320, height: 208 }, // purple mark only
} as const;

/** The AARVEX logo as a link to the home page. Set the height with a class such as "h-9". */
export function Logo({ variant = "full", className, priority = false }: { variant?: keyof typeof FILES; className?: string; priority?: boolean }) {
  const f = FILES[variant];
  return (
    <Link href="/" aria-label="AARVEX home" className="inline-block shrink-0">
      <Image src={f.src} width={f.width} height={f.height} alt="AARVEX" priority={priority} className={cn("h-9 w-auto", className)} />
    </Link>
  );
}
