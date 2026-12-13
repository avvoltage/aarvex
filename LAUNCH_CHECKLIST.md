# AARVEX launch checklist

Tick every box. Do sections B to F on the **test site first**, then repeat A and the key flows on the **live domain** before announcing it.
Test on: a laptop, an **Android** phone and an **iPhone**.

## A. Automatic check
- [ ] `npm run preflight` shows no ✘ (crosses)
- [ ] `npm test` and `npm run typecheck` pass; `npm audit` shows 0 vulnerabilities
- [ ] The Vercel build is green and the site opens over `https://` with a padlock

## B. Customer flows
**Browsing**
- [ ] Home page loads; categories, featured tabs, deals and footer links all work (no 404)
- [ ] Shop: each filter works (category, brand, price, in stock, rating), sort works, pages 1 and 2 work, "clear" works
- [ ] Search finds a product by name, by brand, and by SKU; a nonsense search shows the "no products" message
- [ ] Product page: photos switch, price, discount, stock, warranty, specs, reviews and related products all show
- [ ] About, FAQ, Shipping, Returns and Contact pages show your real contact details and your real policies
- [ ] Deals page lists only discounted products

**Cart and checkout (not signed in)**
- [ ] Add to cart from a card and from a product page; the header count updates
- [ ] Change quantity, remove an item, empty cart shows the empty message
- [ ] You can't add more than the stock; an out-of-stock product can't be added
- [ ] Coupon: a wrong code shows an error; a correct one reduces the total
- [ ] Delivery charge: ৳ for inside Dhaka (free over the threshold), ৳ for outside Dhaka; the total changes when you switch
- [ ] Checkout with bad phone, bad email and empty fields shows clear errors next to each field
- [ ] **Cash on Delivery order** goes through and shows an order number; stock goes down by the quantity

**Mobile payment (use a real small amount from your own account)**
- [ ] bKash, Nagad and Rocket appear only if you added a number for them
- [ ] Checkout shows the right number, account type wording and **exact amount**
- [ ] Missing or malformed TrxID is refused; a valid one places the order as "awaiting verification"
- [ ] The **same TrxID can't be used on a second order**
- [ ] The order can't be confirmed in admin until the payment is verified

**Signed in**
- [ ] Google sign-in works on desktop and phone, and sign-out works
- [ ] Wishlist heart works from cards and the product page; the wishlist page lists items; removing works
- [ ] Add, edit, delete and set-default for addresses; picking a saved address at checkout fills the form; "save this address" works
- [ ] My orders shows your orders with the right status; a rejected payment lets you send a corrected TrxID
- [ ] After an order is **Delivered**, you can write one review; a second review of the same purchase is refused; the review appears on the product page with "Verified purchase"
- [ ] Someone else's order, address or payment can't be opened by changing the link

## C. Admin flows
- [ ] Super Admin sign-in works; `/admin` shows 404 to a signed-in non-staff Google account and sends signed-out visitors to sign-in
- [ ] Invite a test person for **each role** and sign in as them. Check each sees only what their role allows (for example Support Staff can't change orders or see revenue)
- [ ] Order lifecycle: Pending, Confirmed, Processing, Shipped, Delivered; steps can't be skipped; each change appears in the audit log
- [ ] Cancel a test order: stock goes back up. Cancel after shipping isn't allowed
- [ ] Payments: **Verify** a correct payment, **Reject** one with a reason, and check the customer sees the reason
- [ ] Refund flow: cancel a paid order, then "Mark refunded" after refunding from your app
- [ ] Inventory: adjust up and down with a reason; it can't go below zero; the change is logged
- [ ] Products: create a product with 2+ photos and category specs, edit it, archive it (it vanishes from the shop), publish it again
- [ ] Reviews: hide one; it leaves the product page and the star average updates
- [ ] Payment numbers: add, disable and delete one; only Super Admin can open that page
- [ ] Two staff open the same order and both change its status: the second gets a "refresh" message

## D. Emails (check inbox **and spam**)
- [ ] Order received (customer) · New order alert (staff) · Payment to verify (staff)
- [ ] Order confirmed · shipped · delivered · cancelled
- [ ] Payment verified · rejected (shows the reason) · refunded
- [ ] Staff invitation email
- [ ] All links open your real domain (not localhost or vercel.app)
- [ ] The admin order page's **Emails** list shows "Sent" for each

## E. Security
- [ ] Padlock shows on every page; `http://` redirects to `https://`; `www` redirects to the main address
- [ ] Open https://securityheaders.com with your address: A grade or close
- [ ] Browser console shows **no** Content-Security-Policy errors on home, shop, product, cart, checkout, account and admin pages (including photo upload). If something is blocked, set `CSP_MODE=report-only`, fix it, switch back
- [ ] "View page source" and search for `AUTH_SECRET`, `API_SECRET`, `postgres://`: none appear
- [ ] In the browser's cookie view the session cookie is **HttpOnly** and **Secure**
- [ ] Rate limit: submit a wrong coupon 20 times quickly; you get a "too many attempts" message
- [ ] Google sign-in is **In production** and works for an account that is not a test user
- [ ] Every key that was ever pasted into a chat or email has been replaced
- [ ] 2-Step Verification is on for your Google, GitHub, Vercel, Neon, Cloudflare, Cloudinary and email-provider accounts and for every staff member

## F. Speed and search visibility
- [ ] Lighthouse (mobile) on home, shop and a product page: Performance and SEO in the green; LCP under 2.5 s, INP under 200 ms, CLS under 0.1
- [ ] Pages feel quick on a normal phone connection in Bangladesh
- [ ] `/robots.txt` and `/sitemap.xml` open and list real products; the **live** site is indexable (test addresses are not)
- [ ] Paste a product address into Google's Rich Results test: Product and breadcrumb data are valid
- [ ] Share a product link on Facebook/WhatsApp: the preview shows a title and photo
- [ ] Add the site to Google Search Console and submit the sitemap

## G. Business readiness
- [ ] Sample products archived and the `AARVEX10` coupon disabled (or intentionally kept)
- [ ] Real products added with good photos, correct prices, stock and warranty months
- [ ] Delivery charges, times and the free-delivery threshold are what you will really charge
- [ ] You have read the Return and Refund Policy and FAQ answers and they match what you actually do (return window, refund time, who pays return delivery)
- [ ] Warranty, Privacy and Terms pages exist or you've decided to add them soon
- [ ] Payment numbers are correct: send ৳10 to each and confirm it arrives
- [ ] A person is named to verify payments and answer the contact details daily
- [ ] Uptime monitor on `/api/health/ready` is running and alerts you
- [ ] Vercel spending limit and usage alerts are on
- [ ] Neon is on the paid plan; you know how to restore; you took a `pg_dump` and **tested restoring it**
- [ ] Domain auto-renewal is on

## H. Go-live day and first week
- [ ] Place one real order yourself on the live domain end to end
- [ ] Watch Vercel logs and the admin Emails list for failures
- [ ] Check Payments and Orders at least twice a day; unverified payment orders hold stock, so cancel stale ones
- [ ] After one week: review any errors, slow pages and customer questions; update the FAQ
