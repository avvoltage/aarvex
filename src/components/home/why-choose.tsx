const REASONS = [
  { title: "Warranty on every product", body: "The warranty period is on each product page, before you buy." },
  { title: "Pay your way", body: "Cash on Delivery, bKash, Nagad or Rocket." },
  { title: "Delivery across Bangladesh", body: "Inside and outside Dhaka, with the charge shown before you confirm." },
  { title: "Real reviews only", body: "Only customers with a delivered order can leave a review." },
];

export function WhyChoose() {
  return (
    <section id="why" className="py-14">
      <div className="container">
        <h2 className="mb-7 text-[clamp(26px,3.4vw,36px)] font-bold">Why choose AARVEX</h2>
        <div className="grid overflow-hidden rounded-2xl border border-border bg-surface sm:grid-cols-2 lg:grid-cols-4">
          {REASONS.map((r, i) => (
            <div key={r.title} className="border-b border-border p-6 last:border-b-0 sm:[&:nth-child(odd)]:border-r lg:border-b-0 lg:border-r lg:last:border-r-0 lg:[&:nth-child(odd)]:border-r">
              <span className="font-heading text-sm font-bold text-accent">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mb-1.5 mt-3 text-lg font-bold">{r.title}</h3>
              <p className="text-[15px] text-muted">{r.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
