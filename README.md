### ⚽ JerseyTown

**Every Club. Every Country. Every Era. One Destination.**


Football jersey store: React + Vite + TypeScript + Tailwind + React Three Fiber on the front, Express + MongoDB on the back.

**JerseyTown** is a global football jersey marketplace designed for football fans who want to explore, discover, customize, and purchase jerseys from clubs and national teams around the world.

From the latest season kits to legendary retro jerseys, JerseyTown brings the world of football fashion into one destination.

---

## 🌍 About The Project

JerseyTown aims to create an interactive football jersey shopping experience where users can:

- Explore football jerseys from clubs worldwide.
- Discover national team collections.
- Browse jerseys from different seasons and eras.
- Filter jerseys by club, country, season, category, and price.
- Preview jerseys using an interactive 3D viewer.
- Rotate jerseys 360 degrees and inspect their details.
- Customize jersey names and numbers.
- Add products to their wishlist and shopping cart.
- Purchase jerseys through a secure checkout system.

Our goal is to combine **football culture, modern e-commerce, and interactive 3D technology** into one platform.

---

## ✨ Key Features

### 🏟️ Global Jersey Collection

- Club football jerseys.
- National team jerseys.
- Home, Away, and Third kits.
- Current season collections.
- Retro and vintage collections.
- Special edition jerseys.

### 🔍 Smart Jersey Discovery

- Search jerseys by name.
- Filter by club and country.
- Filter by season.
- Filter by jersey type.
- Filter by quality category.
- Sort by price and popularity.

### 🎮 Interactive 3D Jersey Preview

- 360-degree jersey rotation.
- Front and back views.
- Zoom and inspection.
- Smooth animations.
- Interactive product presentation.

### 👕 Jersey Categories

| Category        | Description                    |
| --------------- | ------------------------------ |
| A               | Premium quality                |
| B               | Standard quality               |
| C               | Budget-friendly quality        |
| Retro           | Historical and vintage jerseys |
| Special Edition | Unique jersey collections      |

### 🛒 E-commerce Features

- User authentication.
- Shopping cart.
- Wishlist.
- Jersey customization.
- Secure checkout.
- Order tracking.
- Payment integration.

### ⚙️ Admin Dashboard

- Add and manage jerseys.
- Upload product images.
- Upload 3D jersey models.
- Manage categories and seasons.
- Manage prices and inventory.
- Track customer orders.

---

## 🛠️ Tech Stack

### Frontend

- React.js
- Vite
- TypeScript
- Tailwind CSS
- Framer Motion
- Three.js
- React Three Fiber
- React Router

### Backend

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose

### Authentication & Services

- JWT Authentication
- bcrypt
- Cloudinary
- Stripe

---


## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Arip-Sunar/JerseyTown.git
```

### 2. Navigate to the project

```bash
cd JerseyTown
```

### 3. Install dependencies

Frontend:

```bash
cd frontend
npm install
```

Backend:

```bash
cd ../backend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the backend folder.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

STRIPE_SECRET_KEY=
```

Never upload real credentials or secret keys to GitHub.

### 5. Run the frontend

```bash
cd frontend
npm run dev
```

### 6. Run the backend

Open another terminal:

```bash
cd backend
npm run dev
```

---

## 🎯 Project Roadmap

- [x] Initial project structure.
- [ ] Premium homepage design.
- [ ] Responsive navigation.
- [ ] Jersey discovery page.
- [ ] Club and country collections.
- [ ] Jersey filtering and search.
- [ ] Jersey product details.
- [ ] Interactive 3D jersey viewer.
- [ ] Jersey customization.
- [ ] User authentication.
- [ ] Shopping cart and wishlist.
- [ ] Checkout and payment integration.
- [ ] Admin dashboard.
- [ ] Deployment.

---

## 💡 Future Vision

JerseyTown aims to become more than just an online jersey store.

Future possibilities include:

- **Jersey Time Machine:** Explore the jersey history of football clubs across different seasons.
- **Jersey Universe:** Discover football clubs and national teams from around the world.
- **3D Jersey Studio:** Interactively inspect and customize football jerseys.
- **Retro Legends:** Explore iconic football shirts from different generations.
- **Community Collection:** Allow football fans to share their favorite jerseys and collections.

---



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

  ## 🤝 Contributions

Contributions, ideas, and suggestions are welcome.

If you have suggestions to improve JerseyTown, feel free to open an issue or submit a pull request.

---

## 📜 Disclaimer

JerseyTown is an independent project. Club names, team identities, trademarks, and official jersey designs belong to their respective owners.

Official branding and product imagery should only be used with appropriate authorization.

---

## 👨‍💻 Developer

**Developed by Arip Sunar**

GitHub: [@Arip-Sunar](https://github.com/Arip-Sunar)

---

