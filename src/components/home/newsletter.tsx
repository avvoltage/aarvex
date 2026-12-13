"use client";

import { useState } from "react";
import { z } from "zod";
import { GhostWord } from "@/components/brand/ghost-word";
import { Button } from "@/components/ui/button";

const emailSchema = z.string().trim().email("Enter a valid email address.");

export function Newsletter() {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = emailSchema.safeParse(new FormData(form).get("email"));
    if (!parsed.success) return setMessage({ ok: false, text: parsed.error.issues[0].message });
    // TODO: POST to /api/newsletter once the newsletter module exists.
    form.reset();
    setMessage({ ok: true, text: "You’re subscribed. Check your inbox to confirm." });
  }

  return (
    <section className="py-14">
      <div className="container">
        <div className="relative flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-2xl border border-border bg-surface p-6 sm:p-10">
          <GhostWord className="-bottom-3 right-4 text-[clamp(90px,14vw,170px)]">Join</GhostWord>
          <div className="relative">
            <h2 className="text-[28px] font-bold">Get new drops first</h2>
            <p className="mt-1.5 text-muted">Product launches and offers. No spam.</p>
          </div>
          <form onSubmit={onSubmit} noValidate className="relative flex min-w-[280px] max-w-[460px] flex-1 flex-wrap gap-2.5">
            <input name="email" type="email" required placeholder="Your email address" aria-label="Email address" className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-background px-4 outline-none focus:border-accent" />
            <Button type="submit">Subscribe</Button>
          </form>
          <p role="status" className={`absolute bottom-3 left-6 text-sm sm:left-10 ${message?.ok ? "text-success" : "text-danger"}`}>{message?.text}</p>
        </div>
      </div>
    </section>
  );
}
