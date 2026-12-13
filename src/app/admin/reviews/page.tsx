import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireAdmin } from "@/modules/auth/admin";
import { displayName } from "@/modules/products/mapper";
import { setReviewStatusAction } from "@/modules/reviews/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reviews — Admin", robots: { index: false } };

export default async function AdminReviews() {
  await requireAdmin("reviews:moderate");
  const reviews = await db.review.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { product: { select: { name: true } }, user: { select: { name: true } } } });
  return (
    <div className="max-w-3xl">
      <h1 className="mb-1 text-3xl font-extrabold">Reviews</h1>
      <p className="mb-5 text-muted">All reviews come from delivered orders. Hide spam or abuse; hidden reviews leave the product page and the star average.</p>
      <div className="grid gap-3">
        {reviews.map((r) => (
          <section key={r.id} className={`rounded-2xl border border-border bg-surface p-4 ${r.status === "HIDDEN" ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p><span className="tracking-widest text-accent">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> <span className="ml-2 text-sm text-muted">{displayName(r.user.name)} on {r.product.name}</span></p>
                <h2 className="mt-1 font-sans text-base font-semibold tracking-normal">{r.title}</h2>
                <p className="mt-1 text-[15px] text-muted">{r.body}</p>
              </div>
              <form action={setReviewStatusAction}>
                <input type="hidden" name="reviewId" value={r.id} />
                <input type="hidden" name="status" value={r.status === "VISIBLE" ? "HIDDEN" : "VISIBLE"} />
                <button className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:border-muted">{r.status === "VISIBLE" ? "Hide" : "Restore"}</button>
              </form>
            </div>
          </section>
        ))}
        {!reviews.length && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted">No reviews yet.</p>}
      </div>
    </div>
  );
}
