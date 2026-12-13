import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  if ((await auth())?.user) redirect("/account");

  return (
    <main className="container grid min-h-[70vh] place-items-center py-16">
      <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 text-center">
        <Logo priority className="mx-auto h-12" />
        <h1 className="mb-2 mt-6 text-3xl font-bold">Sign in</h1>
        <p className="mb-7 text-muted">Use your Google account to track orders, save addresses and keep a wishlist.</p>
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/account" });
          }}
        >
          <Button type="submit" variant="secondary" className="w-full">Continue with Google</Button>
        </form>
      </div>
    </main>
  );
}
