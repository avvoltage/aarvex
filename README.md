# AARVEX

> **Going live?** Read `DEPLOYMENT.md` (step by step, free test phase first) and finish `LAUNCH_CHECKLIST.md`. Run `npm run preflight` to see what is left.

Premium gadgets and tech accessories store for Bangladesh.
Next.js (App Router) · TypeScript · Tailwind CSS · modular monolith.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (Vitest)
npm run typecheck
npm run build
npm run preflight   # checks your settings and database and lists what is left before launch
```

## Database (PostgreSQL + Prisma 7)

```bash
cp .env.example .env            # set DATABASE_URL (and optionally SEED_ADMIN_EMAIL, SEED_DEMO=1)
npm install                     # also runs `prisma generate`
npm run db:setup                # creates the tables, adds the safety rules, adds the starting data
```

On Vercel this happens automatically on every deploy (`npm run vercel-build`). To test the database code against a real PostgreSQL: `TEST_DATABASE_URL=postgresql://... npm run test:db`.

`prisma/constraints.sql` holds rules Prisma can't express (rating 1 to 5, non-negative stock, search indexes) and is safe to run repeatedly.
The seed creates roles and permissions, 7 categories with their spec attributes, 12 products with stock, delivery rules, and the `AARVEX10` coupon.
Set `SEED_ADMIN_EMAIL` to create the first Super Admin.

## Sign-in and staff access

Create a Google OAuth client (redirect URL `http://localhost:3000/api/auth/callback/google`), then set `AUTH_SECRET` (`npx auth secret`), `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` in `.env`.

- Customers sign in at `/sign-in` with Google (verified email required). Sessions are stored in the database; Auth.js cookies are HTTP-only.
- Staff are separate. Google sign-in never grants admin access. A Super Admin invites an email; that person becomes active staff the first time they sign in with it. Seed the first one with `SEED_ADMIN_EMAIL`.
- `/admin` is hidden (404) for anyone who is not active staff. Use `requireAdmin("products:write")` in admin pages and `adminRoute("orders:update", handler)` in API routes. Record important actions with `logAudit()`.
- `GET /api/admin/me` shows the current staff member's roles and permissions.

## Cart and orders

- Guests get a cart tied to an HTTP-only cookie; after sign-in it merges into the customer's cart.
- Quantities are limited to stock and 10 per product. Prices, coupon, delivery fee and stock are recalculated on the server when the order is placed (`src/services/order-service.ts`), inside one transaction. Stock is taken with a conditional update, so two buyers can't both get the last item.
- Payment is Cash on Delivery or manual mobile payment (see below).
- Test coupon: `AARVEX10`. Order confirmation pages show no personal details.

## Admin panel

Sections show only for staff whose role has the permission, and every server action re-checks it (`authorize()` in `src/modules/auth/admin.ts`).
Order changes go through `src/services/admin-order-service.ts`: allowed status steps only, stock restored on cancel or return, Cash on Delivery payments marked paid on delivery, and an audit entry written in the same transaction.
Invitations don't send email yet: the invited person becomes staff the first time they sign in with that Google email, within 7 days.

## Product management and images

`/admin/products/new` and `/admin/products/[id]/edit` (needs `products:write`). The specification fields come from the chosen category's attributes, so new kinds of product need no code changes.

Images upload straight from the browser to Cloudinary with a one-time signature from `POST /api/admin/uploads/sign`; the API secret never reaches the browser. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. Uploads are restricted to JPG, PNG, WebP and AVIF in the `aarvex/products` folder (5 MB limit is checked in the browser; also set a size limit on your Cloudinary account). Removed images are deleted from Cloudinary after the product saves.

## Customer features

- **Wishlist:** heart buttons work for signed-in customers (signed-out visitors are sent to sign in). `/account/wishlist` lists saved products.
- **Addresses:** up to 10 saved addresses at `/account/addresses`. At checkout a signed-in customer can pick one or save the new address. Every change is filtered by the signed-in user's id on the server.
- **Reviews:** a customer can review a product only from their own delivered order, once per purchase (`Review.orderItemId` is unique). Ratings are recalculated in the same transaction. Staff can hide or restore reviews at `/admin/reviews`.

## Payments (manual, no gateway)

1. Super Admin adds the store's bKash, Nagad and Rocket numbers at `/admin/payments/accounts`. Methods with no active number don't appear at checkout.
2. At checkout the customer picks a method, sees the number and exact amount to send, pays in their own app, then enters the number they paid from and the transaction ID (TrxID).
3. The order is placed with the payment *awaiting verification*. Staff with `payments:verify` (Super Admin, Finance Manager) open `/admin/payments`, compare the TrxID, sender number and amount with their app, then **Verify** or **Reject** (a reason is required).
4. A mobile-payment order can't be confirmed until a payment is verified. A rejected payment lets the signed-in customer send a corrected TrxID from `/account/orders`.
5. One TrxID can only be used on one order (unique in the database). Stock is taken when the order is placed; cancelling an order puts it back. If a verified order is cancelled, staff send the refund from their app and record it with **Mark refunded**.

Not automatic yet: unverified orders are never cancelled on a timer, and guests can't resubmit a rejected TrxID (they contact support).

## Look and feel

The design follows your reference: near-black panels with thin outlines, an indigo accent that matches the logo, huge faded words behind panels, big product shots, and small outlined circle buttons. Colours and corner sizes are set once in `tailwind.config.ts`; `tests/design.test.tsx` fails if a colour change would make text hard to read. Until products have photos, each category shows a drawn illustration (`src/components/brand/product-art.tsx`), and real photos replace it automatically. The home page slider shows up to four featured products (mark products as Featured in the admin).

## Logo and brand images

Your logo (a purple "Ai" mark with the white "Aarvex gadgets" wordmark) is used in the header, footer, sign-in page, admin panel and emails. The white wordmark is made for dark backgrounds. Files: `public/logo.png` (full), `public/logo-mark.png` (mark only), `public/logo-email.png`, `public/og-default.png` (the picture shown when the site is shared), and `src/app/icon.png` / `apple-icon.png` (browser tab and phone home-screen icons). To replace the logo, overwrite these files at the same sizes (`tests/brand.test.ts` checks them). 

## Information pages

`/about`, `/faq`, `/shipping-policy`, `/return-policy`, `/contact` and `/deals`. Delivery fees, times and the free-delivery threshold come from the delivery settings in the database, so these pages always match checkout.

**Review before launch:** the return window (7 days), refund time and the return rules are sensible defaults, not your decisions. Edit `src/constants/store-info.ts` and the wording in `src/app/(store)/return-policy/page.tsx` to match what you really offer. Set contact details with the `NEXT_PUBLIC_SUPPORT_*` and `NEXT_PUBLIC_STORE_ADDRESS` variables. Warranty, Privacy and Terms pages are not included (they need your own legal wording), so their footer links are removed for now.

## Order emails

Emails go out through a provider's web API (no email library, so no extra dependencies): **Resend** or **Brevo**, both with free plans. Set `EMAIL_PROVIDER`, `EMAIL_API_KEY` and `EMAIL_FROM` (an address on a domain you've verified with the provider, with its SPF and DKIM records added, otherwise mail lands in spam). Without them the store works normally and nothing is sent.

- **Customer:** order received; order confirmed, shipped, delivered, cancelled; payment verified, rejected (with the reason) and refunded.
- **Staff:** new order and "payment to verify" alerts to `ORDER_NOTIFY_EMAIL` (comma-separated), and an invitation email to new staff.
- Emails are sent after the page responds, so a slow or failed email never delays or breaks an order. Every attempt is recorded and shown on the order page in the admin (Sent, Failed, or Not sent because email isn't set up).
- Customer-supplied text is HTML-escaped in every email.

## Security

See `SECURITY.md` for what is protected and the pre-launch checklist. In short: the app refuses to start in production with missing settings, sends a nonce-based Content-Security-Policy, rate-limits sensitive actions, and checks permissions on the server.

## Structure

- `src/app/(store)` public storefront: home, `/shop`, `/categories`, `/categories/[slug]`, `/products/[slug]`, `/search` `/cart`, `/checkout`, `/order/[orderNumber]`
- `src/app/(account)` customer account: overview, orders, addresses, wishlist, reviews
- `src/app/admin` admin panel: dashboard, orders, products, inventory, staff, audit log
- `src/app/api` API routes; every response uses `{ success, message, data, error }`
- `src/components` layout, home, products, ui
- `src/modules` business logic per domain (auth, products, cart, orders, payments, ...)
- `src/services` payment, order, inventory, shipping, notification services
- `src/lib`, `src/hooks`, `src/types`, `src/constants`, `src/data` (temporary demo data)
- `prisma/` schema, seed and `constraints.sql`; `src/generated/prisma` is created by `prisma generate`
- `tests/` Vitest unit tests; Playwright is added later

## Design tokens

Colors and fonts live in `tailwind.config.ts` (background `#0B0D10`, accent `#FF6B35`, Manrope for headings, Inter for body).
