import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ReviewForm } from "@/components/account/review-form";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My reviews", robots: { index: false } };

export default async function ReviewsPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  const userId = session.user.id;
  const [toReview, mine] = await Promise.all([
    db.orderItem.findMany({
      where: { productId: { not: null }, review: null, order: { userId, status: "DELIVERED" } },
      orderBy: { order: { createdAt: "desc" } }, take: 30,
      include: { order: { select: { orderNumber: true } }, product: { select: { slug: true } } },
    }),
    db.review.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, include: { product: { select: { name: true, slug: true } } } }),
  ]);

  return (
    <main className="container max-w-3xl py-10">
      <h1 className="mb-6 text-3xl font-extrabold">Reviews</h1>

      <h2 className="mb-3 text-xl font-bold">Ready to review</h2>
      {toReview.length ? (
        <div className="mb-10 grid gap-4">
          {toReview.map((i) => (
            <section key={i.id} className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="font-sans text-base font-semibold tracking-normal">{i.product ? <Link href={`/products/${i.product.slug}`} className="hover:text-accent">{i.name}</Link> : i.name}</h3>
              <p className="text-[13px] text-muted">Order {i.order.orderNumber}</p>
              <ReviewForm orderItemId={i.id} />
            </section>
          ))}
        </div>
      ) : <p className="mb-10 rounded-2xl border border-dashed border-border p-8 text-center text-muted">Nothing to review right now. You can review a product once its order is delivered.</p>}

      <h2 className="mb-3 text-xl font-bold">Your reviews</h2>
      {mine.length ? mine.map((r) => (
        <article key={r.id} className="mb-3 rounded-2xl border border-border bg-surface p-5">
          <p><span className="tracking-widest text-accent">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> {r.status === "HIDDEN" && <span className="ml-2 text-xs text-muted">Hidden by our team</span>}</p>
          <h3 className="mt-1 font-sans text-base font-semibold tracking-normal">{r.title}</h3>
          <p className="text-[13px] text-muted"><Link href={`/products/${r.product.slug}`} className="hover:text-accent">{r.product.name}</Link></p>
          <p className="mt-2 text-muted">{r.body}</p>
        </article>
      )) : <p className="text-muted">You haven’t written any reviews yet.</p>}
    </main>
  );
}
