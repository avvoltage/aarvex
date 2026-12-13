import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { getAdminContext } from "@/modules/auth/admin";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  const admin = await getAdminContext();

  return (
    <main className="container max-w-2xl py-12">
      <h1 className="text-3xl font-extrabold">{session.user.name ?? "My account"}</h1>
      <p className="mb-8 text-muted">{session.user.email}</p>
      <div className="flex flex-wrap gap-3">
        {admin && <Button asChild><Link href="/admin">Open admin panel</Link></Button>}
        <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
          <Button type="submit" variant="secondary">Sign out</Button>
        </form>
      </div>
    </main>
  );
}
