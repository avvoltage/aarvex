"use client";

import { Button } from "@/components/ui/button";

// Shown when a page fails. The real error stays in the server logs; visitors only see a reference code.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="container grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <h1 className="text-3xl font-extrabold">Something went wrong</h1>
        <p className="mb-6 mt-2 text-muted">Please try again. If it keeps happening, contact us{error.digest && <> and quote <b className="text-foreground">{error.digest}</b></>}.</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
