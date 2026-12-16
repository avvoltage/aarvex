// Runs the real database code against a real PostgreSQL. Skipped unless TEST_DATABASE_URL is set:
//   TEST_DATABASE_URL=postgresql://... npx vitest run tests/integration
// The database must already have its tables and the seed data (see DEPLOYMENT.md).
import { beforeAll, describe, expect, it, vi } from "vitest";

const URL = process.env.TEST_DATABASE_URL;
if (URL) process.env.DATABASE_URL = URL;

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void fn() }));
const state = vi.hoisted(() => ({ session: null as null | { user: { id: string; email: string; name: string } }, ip: "203.0.113.9", jar: new Map<string, string>() }));
vi.mock("@/auth", () => ({ auth: async () => state.session }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": state.ip }),
  cookies: async () => ({ get: (k: string) => (state.jar.has(k) ? { name: k, value: state.jar.get(k)! } : undefined), set: (k: string, v: string) => void state.jar.set(k, v), delete: (k: string) => void state.jar.delete(k) }),
}));

let n = 0;
const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

describe.skipIf(!URL)("real database", () => {
  let db: typeof import("@/lib/db").db;
  let catId: string, brandId: string;

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    catId = (await db.category.findUniqueOrThrow({ where: { slug: "headphones" } })).id;
    brandId = (await db.brand.findFirstOrThrow()).id;
  });

  const makeProduct = async (stock: number, price = 1000, extra: Record<string, unknown> = {}) => {
    const id = uid();
    return db.product.create({ data: { sku: `T-${id}`.toUpperCase(), slug: `t-${id}`, name: `Test ${id}`, brandId, categoryId: catId, price, status: "PUBLISHED", inventory: { create: { available: stock } }, ...extra }, include: { inventory: true } });
  };
  const makeCart = async (items: { productId: string; quantity: number }[]) => db.cart.create({ data: { sessionId: uid(), items: { create: items } } });
  const input = (over: Record<string, unknown> = {}) => ({ customerName: "Rafi Ahmed", customerEmail: "rafi@example.com", customerPhone: "01712345678", district: "Dhaka", area: "Mirpur", addressLine: "House 12, Road 4", zone: "INSIDE_DHAKA", paymentMethod: "CASH_ON_DELIVERY", ...over }) as import("@/modules/orders/schemas").CheckoutInput;
  const stockOf = async (productId: string) => (await db.inventory.findUniqueOrThrow({ where: { productId } })).available;
  const admin = async () => {
    const user = await db.user.upsert({ where: { email: "owner@example.com" }, update: {}, create: { email: "owner@example.com", name: "Owner" } });
    state.session = { user: { id: user.id, email: user.email, name: "Owner" } };
    return user;
  };

  describe("catalogue", () => {
    it("lists, filters, searches and sorts published products", async () => {
      const { listProducts, listCategories, heroProducts, homeProducts, getProductBySlug } = await import("@/modules/products/queries");
      const { parseListParams } = await import("@/modules/products/schemas");
      const all = await listProducts(parseListParams({}));
      expect(all.total).toBeGreaterThanOrEqual(12);
      const nova = await listProducts(parseListParams({ q: "nova" }));
      expect(nova.products.every((p) => /nova/i.test(p.name + p.brand))).toBe(true);
      expect(nova.total).toBeGreaterThan(0);
      expect((await listProducts(parseListParams({ q: "NV-X1-BLK" }))).total).toBe(1);
      const cheap = await listProducts(parseListParams({ maxPrice: "2000", sort: "price_asc" }));
      expect(cheap.products.every((p) => p.price <= 2000)).toBe(true);
      expect(cheap.products.map((p) => p.price)).toEqual([...cheap.products.map((p) => p.price)].sort((a, b) => a - b));
      expect((await listProducts(parseListParams({ category: "mice" }))).products.every((p) => p.category === "mice")).toBe(true);
      expect((await listProducts(parseListParams({ sale: "1" }))).products.every((p) => p.regularPrice! > p.price)).toBe(true);
      expect((await listProducts(parseListParams({ inStock: "1" }))).products.every((p) => p.inStock)).toBe(true);
      const cats = await listCategories();
      expect(cats.find((c) => c.slug === "headphones")?.minPrice).toBeGreaterThan(0);
      expect((await heroProducts()).length).toBeGreaterThan(0);
      expect((await homeProducts()).best.length).toBe(4);
      const detail = await getProductBySlug("nova-x1-wireless-headphones");
      expect(detail?.product.specs.length).toBeGreaterThan(0);
      expect(await getProductBySlug("no-such-product")).toBeNull();
    });
  });

  describe("rate limiting", () => {
    it("allows the limit, blocks beyond it, and counts each visitor separately", async () => {
      const { rateLimited, LIMITS } = await import("@/lib/rate-limit");
      state.ip = `198.51.100.${Math.floor(Math.random() * 200) + 1}`;
      for (let i = 0; i < LIMITS.coupon.max; i++) expect(await rateLimited("coupon")).toBeNull();
      expect(await rateLimited("coupon")).toContain("Too many attempts");
      state.ip = "198.51.100.250";
      expect(await rateLimited("coupon")).toBeNull();
    });
  });

  describe("placing orders", () => {
    it("creates a Cash on Delivery order with the right totals, takes stock, empties the cart and logs the email", async () => {
      const { placeOrder } = await import("@/services/order-service");
      const p = await makeProduct(5, 1500);
      const cart = await makeCart([{ productId: p.id, quantity: 2 }]);
      const r = await placeOrder({ input: input(), cartId: cart.id });
      expect(r.ok).toBe(true);
      const order = await db.order.findUniqueOrThrow({ where: { orderNumber: (r as { orderNumber: string }).orderNumber }, include: { items: true, payments: true } });
      expect(Number(order.subtotal)).toBe(3000);
      expect(Number(order.shippingFee)).toBe(0); // free inside Dhaka at 3,000
      expect(Number(order.total)).toBe(3000);
      expect(order.items[0]).toMatchObject({ name: p.name, sku: p.sku, quantity: 2 });
      expect(order.payments[0]).toMatchObject({ method: "CASH_ON_DELIVERY", status: "PENDING" });
      expect(await stockOf(p.id)).toBe(3);
      expect(await db.cartItem.count({ where: { cartId: cart.id } })).toBe(0);
      expect(await db.stockMovement.count({ where: { orderId: order.id, type: "SOLD" } })).toBe(1);
      await vi.waitFor(async () => expect(await db.emailLog.count({ where: { orderId: order.id, template: "order_placed" } })).toBe(1));
    });

    it("applies the AARVEX10 coupon and counts its use", async () => {
      const { placeOrder } = await import("@/services/order-service");
      const before = (await db.coupon.findUniqueOrThrow({ where: { code: "AARVEX10" } })).usedCount;
      const p = await makeProduct(5, 1000);
      const cart = await makeCart([{ productId: p.id, quantity: 1 }]);
      const r = await placeOrder({ input: input({ zone: "OUTSIDE_DHAKA" }), cartId: cart.id, couponCode: "AARVEX10" });
      const order = await db.order.findUniqueOrThrow({ where: { orderNumber: (r as { orderNumber: string }).orderNumber } });
      expect([Number(order.discount), Number(order.shippingFee), Number(order.total)]).toEqual([100, 120, 1020]);
      expect((await db.coupon.findUniqueOrThrow({ where: { code: "AARVEX10" } })).usedCount).toBe(before + 1);
    });

    it("never sells the same last item twice", async () => {
      const { placeOrder } = await import("@/services/order-service");
      const p = await makeProduct(1);
      const carts = await Promise.all([1, 2, 3].map(() => makeCart([{ productId: p.id, quantity: 1 }])));
      const results = await Promise.all(carts.map((c) => placeOrder({ input: input(), cartId: c.id })));
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      expect(results.filter((r) => !r.ok).every((r) => !r.ok && r.code === "OUT_OF_STOCK")).toBe(true);
      expect(await stockOf(p.id)).toBe(0);
      expect(await db.order.count({ where: { items: { some: { productId: p.id } } } })).toBe(1); // failed attempts left nothing behind
    });

    it("refuses an empty cart and an unavailable payment method", async () => {
      const { placeOrder } = await import("@/services/order-service");
      expect(await placeOrder({ input: input(), cartId: (await makeCart([])).id })).toMatchObject({ ok: false, code: "EMPTY_CART" });
      const p = await makeProduct(2);
      const cart = await makeCart([{ productId: p.id, quantity: 1 }]);
      const r = await placeOrder({ input: input({ paymentMethod: "BKASH", senderNumber: "01812345678", transactionId: `TRX${uid()}`.toUpperCase() }), cartId: cart.id });
      expect(r).toMatchObject({ ok: false, code: "PAYMENT" }); // no bKash number has been added yet
      expect(await stockOf(p.id)).toBe(2);
    });

    it("takes bKash payments, shows the number paid to, and refuses a reused transaction ID", async () => {
      const { placeOrder } = await import("@/services/order-service");
      await db.paymentAccount.upsert({ where: { method_number: { method: "BKASH", number: "01711111111" } }, update: { isActive: true }, create: { method: "BKASH", number: "01711111111" } });
      const trx = `TRX${uid()}`.toUpperCase();
      const p = await makeProduct(5);
      const first = await placeOrder({ input: input({ paymentMethod: "BKASH", senderNumber: "01812345678", transactionId: trx }), cartId: (await makeCart([{ productId: p.id, quantity: 1 }])).id });
      expect(first.ok).toBe(true);
      const pay = await db.payment.findUniqueOrThrow({ where: { transactionId: trx } });
      expect(pay).toMatchObject({ method: "BKASH", status: "PENDING", receivedAccount: "01711111111", senderNumber: "01812345678" });
      const second = await placeOrder({ input: input({ paymentMethod: "BKASH", senderNumber: "01812345678", transactionId: trx }), cartId: (await makeCart([{ productId: p.id, quantity: 1 }])).id });
      expect(second).toMatchObject({ ok: false, code: "PAYMENT" });
      expect(await stockOf(p.id)).toBe(4);
    });
  });

  describe("staff access", () => {
    it("activates an invited Super Admin on first sign-in and gives every permission; strangers get nothing", async () => {
      const { getAdminContext } = await import("@/modules/auth/admin");
      const user = await admin();
      const ctx = await getAdminContext();
      expect(ctx?.roles).toContain("super_admin");
      expect(ctx?.permissions.length).toBe(20);
      expect((await db.admin.findUniqueOrThrow({ where: { email: "owner@example.com" } })).status).toBe("ACTIVE");
      expect((await db.admin.findUniqueOrThrow({ where: { email: "owner@example.com" } })).userId).toBe(user.id);
      state.session = { user: { id: "someone-else", email: "stranger@example.com", name: "X" } };
      expect(await (await import("@/modules/auth/admin")).authorize("orders:read")).toBeNull();
      await admin();
    });
  });

  describe("order management", () => {
    const place = async (over: Record<string, unknown> = {}, qty = 1) => {
      const { placeOrder } = await import("@/services/order-service");
      const p = await makeProduct(5, 1000);
      const r = await placeOrder({ input: input(over), cartId: (await makeCart([{ productId: p.id, quantity: qty }])).id });
      const order = await db.order.findUniqueOrThrow({ where: { orderNumber: (r as { orderNumber: string }).orderNumber }, include: { payments: true } });
      return { p, order };
    };

    it("moves a COD order step by step, marks cash as received on delivery, and rejects skipped steps", async () => {
      const { changeOrderStatus } = await import("@/services/admin-order-service");
      const { getAdminContext } = await import("@/modules/auth/admin");
      await admin(); const ctx = (await getAdminContext())!;
      const { order } = await place();
      expect((await changeOrderStatus(ctx, order.id, "SHIPPED")).ok).toBe(false);
      for (const s of ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const) expect((await changeOrderStatus(ctx, order.id, s)).ok).toBe(true);
      expect((await db.payment.findFirstOrThrow({ where: { orderId: order.id } })).status).toBe("SUCCESSFUL");
      expect(await db.shipment.count({ where: { orderId: order.id, status: "DELIVERED" } })).toBe(1);
      expect(await db.auditLog.count({ where: { entityId: order.id, action: "order.status_changed" } })).toBe(4);
    });

    it("won't confirm a mobile-payment order until the payment is verified; cancelling returns the stock", async () => {
      const { changeOrderStatus } = await import("@/services/admin-order-service");
      const { reviewPaymentAction } = await import("@/modules/payments/actions");
      const { getAdminContext } = await import("@/modules/auth/admin");
      await admin(); const ctx = (await getAdminContext())!;
      const { p, order } = await place({ paymentMethod: "BKASH", senderNumber: "01812345678", transactionId: `TRX${uid()}`.toUpperCase() }, 2);
      expect((await changeOrderStatus(ctx, order.id, "CONFIRMED")).message).toContain("Verify");
      const fd = (d: string, reason = "") => { const f = new FormData(); f.set("paymentId", order.payments[0].id); f.set("decision", d); if (reason) f.set("reason", reason); return f; };
      expect(await reviewPaymentAction(undefined, fd("REJECT"))).toMatchObject({ ok: false }); // needs a reason
      expect(await reviewPaymentAction(undefined, fd("VERIFY"))).toMatchObject({ ok: true });
      expect(await reviewPaymentAction(undefined, fd("VERIFY"))).toMatchObject({ ok: false }); // already handled
      expect((await changeOrderStatus(ctx, order.id, "CONFIRMED")).ok).toBe(true);
      expect(await stockOf(p.id)).toBe(3);
      expect((await changeOrderStatus(ctx, order.id, "CANCELLED")).ok).toBe(true);
      expect(await stockOf(p.id)).toBe(5);
      expect((await changeOrderStatus(ctx, order.id, "PENDING" as never)).ok).toBe(false);
      await vi.waitFor(async () => expect(await db.emailLog.count({ where: { orderId: order.id, template: { in: ["payment_verified", "order_confirmed", "order_cancelled"] } } })).toBe(3));
    });

    it("adjusts stock by hand but never below zero", async () => {
      const { adjustStock } = await import("@/services/admin-order-service");
      const { getAdminContext } = await import("@/modules/auth/admin");
      await admin(); const ctx = (await getAdminContext())!;
      const p = await makeProduct(3);
      expect((await adjustStock(ctx, p.id, -5, "damaged")).ok).toBe(false);
      expect((await adjustStock(ctx, p.id, 7, "new shipment")).ok).toBe(true);
      expect(await stockOf(p.id)).toBe(10);
      expect((await adjustStock(ctx, p.id, -10, "audit")).ok).toBe(true);
      expect(await stockOf(p.id)).toBe(0);
    });
  });

  describe("reviews", () => {
    it("only lets the buyer review a delivered purchase, once, and keeps the star average right", async () => {
      const { submitReviewAction, setReviewStatusAction } = await import("@/modules/reviews/actions");
      const { placeOrder } = await import("@/services/order-service");
      const buyer = await db.user.create({ data: { email: `buyer-${uid()}@example.com`, name: "Buyer One" } });
      const p = await makeProduct(5);
      const r = await placeOrder({ input: input(), cartId: (await makeCart([{ productId: p.id, quantity: 1 }])).id, userId: buyer.id });
      const order = await db.order.findUniqueOrThrow({ where: { orderNumber: (r as { orderNumber: string }).orderNumber }, include: { items: true } });
      const itemId = order.items[0].id;
      const fd = (rating: string) => { const f = new FormData(); f.set("orderItemId", itemId); f.set("rating", rating); f.set("title", "Great sound"); f.set("body", "Really happy with this one."); return f; };

      state.session = { user: { id: buyer.id, email: buyer.email, name: "Buyer One" } };
      expect((await submitReviewAction(undefined, fd("5")))?.message).toContain("delivered");
      await db.order.update({ where: { id: order.id }, data: { status: "DELIVERED" } });
      state.session = { user: { id: "another-user", email: "x@example.com", name: "X" } };
      expect((await submitReviewAction(undefined, fd("5")))?.message).toContain("couldn’t find");
      state.session = { user: { id: buyer.id, email: buyer.email, name: "Buyer One" } };
      expect(await submitReviewAction(undefined, fd("4"))).toMatchObject({ ok: true });
      expect((await submitReviewAction(undefined, fd("5")))?.message).toContain("already reviewed");
      expect(await db.product.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ ratingCount: 1 });
      expect(Number((await db.product.findUniqueOrThrow({ where: { id: p.id } })).ratingAverage)).toBe(4);

      await admin();
      const review = await db.review.findFirstOrThrow({ where: { productId: p.id } });
      const hide = new FormData(); hide.set("reviewId", review.id); hide.set("status", "HIDDEN");
      await setReviewStatusAction(hide);
      expect(await db.product.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ ratingCount: 0 });
      await expect(db.review.update({ where: { id: review.id }, data: { rating: 9 } })).rejects.toThrow(); // database refuses a 9-star rating
    });
  });

  describe("cart and account", () => {
    it("merges a guest cart into the customer's cart after sign-in", async () => {
      const { addToCartAction } = await import("@/modules/cart/actions");
      const { getCartLines } = await import("@/modules/cart/cart");
      state.session = null; state.jar.clear(); state.ip = `192.0.2.${Math.floor(Math.random() * 200) + 1}`;
      const a = await makeProduct(5), b = await makeProduct(5);
      expect((await addToCartAction(a.id, 2)).ok).toBe(true);
      const user = await db.user.create({ data: { email: `m-${uid()}@example.com` } });
      state.session = { user: { id: user.id, email: user.email, name: "M" } };
      expect((await addToCartAction(b.id, 1)).ok).toBe(true); // first change after signing in triggers the merge
      const lines = await getCartLines();
      expect(lines.map((l) => [l.productId, l.quantity]).sort()).toEqual([[a.id, 2], [b.id, 1]].sort());
      expect(await db.cart.count({ where: { userId: user.id } })).toBe(1);
      expect(state.jar.has("aarvex_cart")).toBe(false);
    });

    it("stops adding more than is in stock", async () => {
      const { addToCartAction } = await import("@/modules/cart/actions");
      const { getCartLines } = await import("@/modules/cart/cart");
      state.session = null; state.jar.clear(); state.ip = `192.0.2.${Math.floor(Math.random() * 200) + 1}`;
      const p = await makeProduct(2);
      await addToCartAction(p.id, 1); await addToCartAction(p.id, 1);
      expect((await addToCartAction(p.id, 1)).message).toContain("Only 2");
      expect((await getCartLines())[0].quantity).toBe(2);
    });

    it("saves, edits and deletes addresses only for the owner, keeping a default", async () => {
      const { saveAddressAction, deleteAddressAction, setDefaultAddressAction } = await import("@/modules/account/actions");
      const u = await db.user.create({ data: { email: `a-${uid()}@example.com` } });
      state.session = { user: { id: u.id, email: u.email, name: "A" } }; state.ip = `192.0.2.${Math.floor(Math.random() * 200) + 1}`;
      const form = (label: string, id?: string) => { const f = new FormData(); for (const [k, v] of Object.entries({ label, fullName: "Rafi Ahmed", phone: "01712345678", district: "Dhaka", area: "Mirpur", line1: "House 12, Road 4" })) f.set(k, v); if (id) f.set("id", id); return f; };
      expect(await saveAddressAction(undefined, form("Home"))).toMatchObject({ ok: true });
      await saveAddressAction(undefined, form("Office"));
      const [home, office] = (await db.address.findMany({ where: { userId: u.id }, orderBy: { createdAt: "asc" } }));
      expect([home.isDefault, office.isDefault]).toEqual([true, false]);
      const d = new FormData(); d.set("id", home.id); await deleteAddressAction(d);
      expect((await db.address.findUniqueOrThrow({ where: { id: office.id } })).isDefault).toBe(true);
      const other = await db.user.create({ data: { email: `o-${uid()}@example.com` } });
      state.session = { user: { id: other.id, email: other.email, name: "O" } };
      const steal = new FormData(); steal.set("id", office.id); await deleteAddressAction(steal); await setDefaultAddressAction(steal);
      expect(await db.address.count({ where: { id: office.id } })).toBe(1); // someone else can't delete it
    });

    it("toggles the wishlist", async () => {
      const { toggleWishlistAction } = await import("@/modules/wishlist/actions");
      const u = await db.user.create({ data: { email: `w-${uid()}@example.com` } });
      const p = await makeProduct(1);
      state.session = null;
      expect(await toggleWishlistAction(p.id)).toMatchObject({ ok: false, needsSignIn: true });
      state.session = { user: { id: u.id, email: u.email, name: "W" } };
      expect(await toggleWishlistAction(p.id)).toMatchObject({ ok: true, wished: true });
      expect(await toggleWishlistAction(p.id)).toMatchObject({ ok: true, wished: false });
    });
  });

  describe("admin dashboard queries", () => {
    it("run: order value per day, low-stock list and status counts", async () => {
      const rows = await db.$queryRaw<{ day: Date; total: string }[]>`SELECT date_trunc('day', "createdAt") AS day, SUM("total")::text AS total FROM "Order" WHERE "createdAt" >= now() - interval '7 days' AND "status" NOT IN ('CANCELLED','RETURNED') GROUP BY 1 ORDER BY 1`;
      expect(rows.length).toBeGreaterThan(0);
      expect(Number(rows[0].total)).toBeGreaterThan(0);
      expect((await db.order.groupBy({ by: ["status"], _count: true })).length).toBeGreaterThan(0);
      expect((await db.inventory.findMany({ where: { available: { lte: 20 } }, include: { product: { select: { name: true } } }, take: 5 })).length).toBeGreaterThan(0);
      const { listCategories } = await import("@/modules/products/queries");
      expect((await listCategories()).length).toBe(7);
    });
  });
});
