import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="container grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <p className="font-heading text-6xl font-extrabold text-accent">404</p>
        <h1 className="mt-2 text-2xl font-bold">We couldn’t find that page</h1>
        <p className="mb-6 mt-2 text-muted">It may have moved, or the link may be wrong.</p>
        <Button asChild><Link href="/shop">Browse the shop</Link></Button>
      </div>
    </main>
  );
}
