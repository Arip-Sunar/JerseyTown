# JerseyTown

Football jersey store: React + Vite + TypeScript + Tailwind + React Three Fiber on the front, Express + MongoDB on the back.

## Run it

You need Node 20.19+ (or 22.12+) and MongoDB (local, a free MongoDB Atlas cluster, or `docker compose up -d`).

```bash
npm run setup                      # installs root, server and client
cp server/.env.example server/.env # Windows: copy server\.env.example server\.env
```

In `server/.env` set `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters), then:

```bash
npm run seed    # demo jerseys, categories, coupons and your admin account
npm run dev     # site on http://localhost:5173, API on :5000
```

Admin dashboard: sign in, then open `/admin`. Demo codes: `WELCOME10`, `RETRO300`.
`npm run seed -- --reset` replaces the catalogue (it deletes your product, club and coupon edits).

Tests (need MongoDB running; they use a separate `jerseytown_test` database): `npm test`

## Layout

```
client/src  components/ (layout, product, three)  pages/ (+ admin)  context/  lib/
server/src  models/  routes/  services/ (pricing, stock)  middleware/  config/  seed.ts
```

Prices, discounts, shipping and stock are decided on the server only.

## 3D models

Without an uploaded model, the product page shows a generated illustrative shirt (labelled as such).
Upload a `.glb` or self-contained `.gltf` per product in Admin. For live name and number on your own model,
add two text-free, UV-mapped planes on the back named `PlayerName` and `PlayerNumber`.
If 3D cannot run on a device, flat images are shown.

## Payments

Cash on Delivery works out of the box. Stripe turns on when `STRIPE_SECRET_KEY` is set. Also set
`STRIPE_WEBHOOK_SECRET` and point a webhook at `/api/payments/webhook` for these events:
`checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`,
`checkout.session.async_payment_failed`. Without the webhook, card orders are never marked paid.

Stripe does not list Nepal as a supported country for merchant accounts (checked December 2026), so a
Nepal-registered business would need a local gateway such as eSewa or Khalti. Neither is built in yet.

## Deploy

`npm run build`, then `npm start` with `NODE_ENV=production`; the API serves the built site too.
In production set `JWT_SECRET` (32+ characters), `CLIENT_URL` (your https address), `MONGODB_URI`
and the three Cloudinary variables (uploads are refused without them).

## Before real customers

- **Licensing:** demo artwork is generic, but club and federation names are trademarks. Sell only stock you
  are entitled to sell, and rewrite each product's authenticity text truthfully.
- Not included: password reset, email verification, order emails, tax invoices, and return/privacy/terms pages.
- The login token is kept in browser storage; consider httpOnly cookies when you harden the site.
- Link-preview tags are added server-side for product pages; other pages set their metadata in the browser.
