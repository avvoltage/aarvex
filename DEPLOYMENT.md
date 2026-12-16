# Putting AARVEX online

Two phases, so you can start today without a domain:

- **Phase A: free test site (now).** Runs on a free `something.vercel.app` address. For testing and showing friends. **No real customers or real orders.**
- **Phase B: launch (after you buy the .com).** Your domain, paid hosting plan, paid database plan, then go live.

Prices and limits below were checked in December 2026. They change, so confirm on each provider's pricing page before paying.

---

## Why two phases

| Service | Phase A (test) | Phase B (live) | Why |
| --- | --- | --- | --- |
| Hosting: Vercel | **Hobby** (free) | **Pro** (about $20/month, includes $20 of usage) | Hobby is for non-commercial use only. A shop taking real orders must be on a paid plan. |
| Database: Neon | **Free** | **Launch** (pay as you go, small stores are often around $15/month) | Free has small monthly limits (about 100 compute-hours and 1 GB). When you pass them the database pauses until next month. Fine for testing, not for customers. |
| Domain | none | .com (you buy it, about a year at a time) | |
| DNS: Cloudflare | not needed | free | |
| Images: Cloudinary | free plan | check its limits | |
| Email: Resend or Brevo | free plan | check its limits | |

---

## Before you start

You need accounts at: **GitHub**, **Neon**, **Google Cloud**, **Vercel**, **Cloudinary**, and **Resend or Brevo**. Use one email address you control and enable 2-step verification on every one.

On your computer: **Node.js 20 or newer** and **Git**. Unzip the project, open a terminal in it, run `npm install`.

---

# Phase A: free test site

## A1. Put the code on GitHub

1. Create a new **private** repository on GitHub (no README).
2. In the project folder: `git init`, `git add .`, `git commit -m "AARVEX"`, then the three commands GitHub shows to connect and push.
3. Check that `.env` is **not** in the repository (it is listed in `.gitignore`). Never commit secrets.

## A2. Create the test database (Neon)

1. In Neon, create a project. Choose the region closest to Bangladesh (Singapore, if offered).
2. Open **Connect**. Copy two addresses:
   - the **pooled** one (the host name contains `-pooler`): this is `DATABASE_URL`;
   - the **direct** one: this is `DIRECT_URL`.
3. In the project folder, copy `.env.example` to `.env` and fill in `DATABASE_URL` and `DIRECT_URL`.

## A3. Tables and starting data: automatic

You don't run any commands for this. Every time Vercel deploys, the build step (`npm run vercel-build`) does four things in order:

1. `prisma db push` creates or updates the tables to match the project. It stops (and the deploy fails, leaving your live site untouched) rather than delete data.
2. `prisma db execute --file prisma/constraints.sql` adds safety rules (a rating can only be 1 to 5, stock can't go below zero) and search indexes. Safe to repeat.
3. `tsx prisma/seed.ts` adds staff roles and permissions, the product categories with their spec fields, the delivery charges, and your Super Admin account. Safe to repeat.
4. `next build` builds the site.

If something is wrong, the reason is in the Vercel build log, usually within the first screen of the "Running npm run vercel-build" part.

**Add these variables in Vercel before deploying** (Settings, Environment Variables):
- `DIRECT_URL`: the Neon **direct** address (the one without `-pooler`). Table changes need it.
- `SEED_ADMIN_EMAIL`: the Google account that becomes your Super Admin, for example `you@gmail.com`.
- `SEED_DEMO` = `1`: **test site only.** Adds 12 sample products and the `AARVEX10` test coupon. Leave it out for the live store.

## A4. Check it worked

Open `https://YOUR-PROJECT.vercel.app/api/health/ready`. It should say `"status":"ready"`. Then open the home page: with `SEED_DEMO=1` you will see sample products.

## A5. Google sign-in

1. Go to console.cloud.google.com and create a project named AARVEX.
2. Open **APIs & Services, then OAuth consent screen** (also called Google Auth Platform). Set the app name to AARVEX, add your support email, choose audience **External**, and save.
3. Open **Credentials, then Create credentials, then OAuth client ID**, type **Web application**.
4. You don't know your Vercel address yet, so first do step A7 and come back to add:
   - **Authorized JavaScript origins:** `https://YOUR-PROJECT.vercel.app` and `http://localhost:3000`
   - **Authorized redirect URIs:** `https://YOUR-PROJECT.vercel.app/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/google`
5. Copy the **Client ID** and **Client secret**: these are `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
6. **Publishing status.** While the app is in **Testing**, only people you list as test users (up to 100) can sign in. Add yourself and your testers, or click **Publish app** to move to **In production** so anyone with a Google account can sign in. The sign-in only asks for name, email and profile picture, which Google treats as basic access.
7. Create a long random value for `AUTH_SECRET`: run `npx auth secret` (or any password generator, 32+ characters).

## A6. Cloudinary (product photos)

Create a Cloudinary account. From the dashboard copy **Cloud name**, **API key** and **API secret** into `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. In its settings, set a maximum upload file size (the app also checks 5 MB in the browser, but a limit on Cloudinary's side is the real protection).

## A7. Deploy to Vercel (free Hobby plan)

1. In Vercel choose **Add New, then Project**, import your GitHub repository.
2. Open **Environment Variables** and add every value from the table below (for **Production** and **Preview**).
3. Deploy. The build creates the tables and starting data (see A3) and then builds the site. The first deploy gives you an address like `https://aarvex-xyz.vercel.app`.
4. Set `NEXT_PUBLIC_SITE_URL` to that exact address, then **redeploy** (values starting with `NEXT_PUBLIC_` are fixed at build time).
5. Go back to A5 step 4 and add that address to Google.
6. The site is hosted in Singapore (`vercel.json`), close to your database and customers.

### Environment variables

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** address |
| `DIRECT_URL` | Neon **direct** address (used to create the tables) |
| `SEED_ADMIN_EMAIL` | your Google email; becomes Super Admin |
| `SEED_DEMO` | `1` on the test site only (sample products) |
| `AUTH_SECRET` | 32+ random characters |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | from Google |
| `NEXT_PUBLIC_SITE_URL` | the full `https://…` address, no trailing slash |
| `CLOUDINARY_CLOUD_NAME`, `_API_KEY`, `_API_SECRET` | from Cloudinary |
| `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM` | optional now; see A8 |
| `ORDER_NOTIFY_EMAIL` | where new-order and payment alerts go (commas for several) |
| `NEXT_PUBLIC_SUPPORT_PHONE`, `_EMAIL`, `_HOURS`, `NEXT_PUBLIC_STORE_ADDRESS` | shown on the Contact page |

Add `SEED_ADMIN_EMAIL` (and `SEED_DEMO=1` on the test site only), as explained in A3.

## A8. Order emails (optional during testing)

Create a Resend or Brevo account, create an API key, and add a sender address. For emails to arrive and not land in spam, the provider needs you to verify a **domain** and add the DNS records it gives you (SPF, DKIM). That has to wait for Phase B. Until then you can leave the `EMAIL_*` values empty: the store works and the admin order page shows "Not sent (email not set up)".

## A9. Sign in and test

1. Open your Vercel address and click the account icon, then **Continue with Google** using the `SEED_ADMIN_EMAIL` account. You are now Super Admin: open `/admin`.
2. In **Admin, Payments, Payment numbers**, add a bKash number so you can test the mobile payment flow.
3. Work through `LAUNCH_CHECKLIST.md` (sections B to F). Use small real amounts for payment tests with your own numbers.
4. Run `npm run preflight` any time on your computer to see what is left. While on a `vercel.app` address it shows warnings, not errors.

The test site tells search engines to ignore it, so it won't show up in Google.

**Remember:** don't give this address to real customers and don't take real orders on the free plan.

---

# Phase B: launch

## B1. Buy the domain and move DNS to Cloudflare

1. Buy your .com from any registrar.
2. In Cloudflare, **Add a site**, choose the Free plan, and enter your domain.
3. At your registrar, change the **nameservers** to the two Cloudflare gives you. This can take from minutes to a day.

## B2. Upgrade before you take real orders

1. **Vercel:** upgrade the project's team to **Pro**.
2. **Neon:** upgrade to the **Launch** plan.
3. In Vercel, set a spending limit and enable usage alerts so a surprise bill is impossible.

## B3. Connect the domain to Vercel

1. In Vercel, **Settings, then Domains**, add `aarvex.com` and `www.aarvex.com`. Choose one as the main address and make the other redirect to it.
2. Vercel shows the DNS records to add. In Cloudflare, **DNS, then Records**, add exactly those. **Set each to "DNS only" (grey cloud), not "Proxied" (orange).** Vercel recommends this setup; proxying can break its certificate setup.
3. Wait until Vercel shows **Valid Configuration** and a certificate is issued.
4. Change `NEXT_PUBLIC_SITE_URL` to `https://aarvex.com` and redeploy.

With DNS-only you don't get Cloudflare's firewall or caching in front of the site. Vercel provides its own network, and the app has its own rate limiting and security headers. If you ever turn the proxy on, also set `TRUST_CLOUDFLARE_IP=1` and read Vercel's notes on proxying first.

## B4. Update Google sign-in for the real domain

In Google Cloud, add the new address:
- **Authorized JavaScript origin:** `https://aarvex.com`
- **Authorized redirect URI:** `https://aarvex.com/api/auth/callback/google`

Add the domain under **Authorized domains** on the consent screen, add a privacy policy and terms link if Google asks, and make sure the app is **In production**. Keep the old `vercel.app` entries until you've confirmed sign-in works on the new address.

## B5. Turn on order emails

1. In Resend or Brevo, add your domain and copy the DNS records it shows.
2. Add them in Cloudflare as **DNS only**.
3. When the provider says the domain is verified, set `EMAIL_PROVIDER`, `EMAIL_API_KEY` and `EMAIL_FROM` (for example `AARVEX <orders@aarvex.com>`) and redeploy.
4. Place a test order and check all the customer and staff emails arrive, and not in spam.

## B6. Start the live store clean

The simplest way to avoid test data: **create a fresh Neon database for production** and keep the test one for staging.

1. In Vercel, change `DATABASE_URL` and `DIRECT_URL` to the new database's addresses.
2. Make sure `SEED_ADMIN_EMAIL` is set and **`SEED_DEMO` is removed**.
3. Redeploy. The tables and starting data are created automatically (see A3).
4. Sign in with Google, then in the admin: add payment numbers, check delivery charges, add real products with photos.

If you reuse the test database instead, remove `SEED_DEMO`, then archive every sample product and disable the `AARVEX10` coupon. `npm run preflight` reminds you.

## B7. Check, then open

```bash
npm run preflight
```

Fix everything it marks with a cross. Then complete `LAUNCH_CHECKLIST.md`.

---

# After launch

## Monitoring

- Create a free uptime monitor (UptimeRobot, Better Stack and similar) pointing at `https://aarvex.com/api/health/ready`. It answers 200 only when the app can reach the database.
- Check Vercel's **Logs** and **Analytics** during the first week.
- On the admin order page, the **Emails** list shows whether each customer email was sent or failed.

## Backups

- Find out how far back Neon can restore on your plan (the window is shorter on the free plan) and know where that button is.
- Also keep your own copy. Weekly, from your computer:
  ```bash
  pg_dump "$DIRECT_URL" -Fc -f aarvex-$(date +%F).dump
  ```
  Store the file somewhere other than your laptop. **Test a restore into an empty database once**, before you need it.

## Updating the site

Push to GitHub and Vercel deploys. The database update runs first; if it fails the deploy stops and the old version keeps running. Before any change that alters the database, take a backup. To undo a bad release, use Vercel's **Instant Rollback** to the previous deployment (this does not undo database changes).

## Keys that leak

If a key is ever pasted in a chat, email or screenshot, replace it: generate a new one in that service's dashboard, update Vercel, redeploy. Keys to know: `AUTH_SECRET`, Google client secret, database passwords, Cloudinary secret, email API key.
