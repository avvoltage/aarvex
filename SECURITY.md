# AARVEX security notes

## What is protected, and how

| Area | Protection |
| --- | --- |
| Sign-in | Google only, verified email required. Database sessions, HTTP-only cookies (Secure in production). |
| Staff access | Separate from customers. Google sign-in never grants it. Invitation by email, 7-day window, linked on first sign-in. `/admin` shows 404 to non-staff. |
| Permissions | Checked on the server for every admin page, action and API route (`requireAdmin`, `authorize`, `adminRoute`). Hiding a button is never the protection. |
| Prices, stock, coupons, delivery | Recalculated on the server when an order is placed, inside one database transaction. The browser's numbers are ignored. |
| Overselling | Stock is taken with a conditional update, so two buyers can't both get the last item. |
| Payments | One transaction ID can only pay one order (database-unique). Orders paid by bKash/Nagad/Rocket can't be confirmed until staff verify. Only Super Admin can change the numbers customers pay to. |
| Customer data | Every account query filters by the signed-in user's id (orders, addresses, wishlist, reviews, payment resubmission). Order confirmation pages show no name, phone or address. |
| Input | Zod validation on every form and action. Slugs, SKUs, numbers and uploads are checked. User text is rendered as text, and structured data escapes `<`. |
| Images | Direct-to-Cloudinary uploads with a one-time server signature (secret never in the browser), allowed formats limited, and only images from our own folder are saved. |
| Cross-site requests | Server actions use Next.js's origin check. Admin API routes also reject any non-GET request whose `Origin` isn't this site. |
| Browser rules | Content-Security-Policy with a per-request nonce, no framing, no content sniffing, HSTS in production, strict referrer and permissions policies. |
| Abuse | Visitor IP comes from Vercel's own header (it can't be forged). Cloudflare's `cf-connecting-ip` is ignored unless `TRUST_CLOUDFLARE_IP=1`, because with DNS-only anyone could fake it. Database-backed rate limits on checkout, coupons, cart, payment resubmission, reviews, addresses and uploads (`src/lib/rate-limit.ts`). |
| Secrets | Server-only. The app refuses to start in production with missing or weak settings (`src/lib/env.ts`). |
| Email | Sent through a provider API with no mail library (the common SMTP library has open advisories with no fix). All customer-supplied text is HTML-escaped; recipients are validated addresses; the API key never appears in a message or log. |
| Audit | Important staff actions are logged with who, what and when. Status and stock changes are logged inside the same transaction. |
| Dependencies | `npm audit` reports 0 vulnerabilities. `package.json` overrides `postcss` (inside Next.js) and `effect` (inside the Prisma CLI) to patched versions. Re-run `npm audit` before each release. |

## Before you go live

1. Set every value in `.env.example`; use a long random `AUTH_SECRET` and a separate database and secrets for production.
2. Host behind HTTPS only. The rate limiter reads the visitor's IP from proxy headers, which is only trustworthy behind your own host's proxy (Vercel, Cloudflare).
3. Open the site in a browser and check the console for Content-Security-Policy messages. If something is blocked, set `CSP_MODE=report-only` while you fix it.
4. In Cloudinary, set a maximum upload size for the account or an upload preset (the 5 MB limit is otherwise only checked in the browser).
5. Turn on automatic database backups and test restoring one.
6. Create the first Super Admin with `SEED_ADMIN_EMAIL`, then sign in once to activate it.
7. Never share `.env` files. Rotate any key that has been pasted in a chat or email.

## Known gaps

- Rate limiting fails open: if the counter table can't be reached, requests are allowed.
- Staff accounts rely on Google's own sign-in protections. Ask staff to turn on Google 2-Step Verification.
- Unverified payment orders are not cancelled automatically.
- Review text is not scanned for spam or abuse beyond staff moderation.
- No Playwright end-to-end tests yet. The unit tests cover rules and validation, not full page flows.
