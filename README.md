# আদি স্বাদ — Aadi Swad

A modern Bangla-first e-commerce web app for authentic Bangladeshi village groceries — honey, rice, ghee/oil, spices, dal, tea & more. Built with React + Vite on the frontend, Express + MongoDB Atlas on the backend, and wired together with React Query for a smooth, near real-time UX. Authentication is self-hosted (email/password with bcrypt + JWT) — no Firebase dependency.

**Live (frontend):** https://aadi-swad.vercel.app
**Backend API base:** `VITE_URL=https://aadiswadbackend.vercel.app`

### Brand assets

- Logos: `client/src/assets/logo-mark.svg`, `logo-horizontal.svg`, `logo-horizontal-reversed.svg`, `logo-stacked.svg` (+ PNG exports)
- Favicon: `client/public/favicon.svg`
- Hero illustration (4:3): `client/src/assets/hero-village.svg` (`.jpg` fallback)
- Palette: Paddy Deep Green `#14532D`, Ripe Paddy Gold `#D99A1A`, Field Green `#16A34A`, Rice Cream `#FAF6EC`
- Facebook page: https://www.facebook.com/profile.php?id=61597418947513

---

## 🧩 What’s inside (TL;DR)

- 🔐 **Auth:** Custom email/password auth — bcrypt password hashes in MongoDB + JWT (7 day expiry). No Firebase.
- 🛒 **Cart & Orders:** variants, stock checks, place/update/cancel; totals & stock validated server-side.
- ⭐ **Reviews:** one review per delivered/completed order, optional anonymous.
- 📦 **Products:** variants, min price, stock, `orderCount` (auto-incremented), featured/status.
- 🧑‍💼 **Admin / Super Admin:** role-based dashboard
  - Add/Manage/Delete products
  - Manage orders + status flow (pending → processing → shipped → delivered → completed / cancelled)
  - Manage users & roles (admin/user)
  - Analytics (`/admin-stats`): revenue (excluding cancelled), daily/monthly trends, top products/customers, status mix
- 🖼️ **Image Upload:** via imgbb API, store hosted URL in DB
- ⚡ **React Query** caching + targeted invalidation
- 🎨 **Tailwind CSS v4**, **Motion**, **Headless UI**, **Recharts**, **react-fast-marquee**
- 🔎 **Product filtering:** category, brand, origin, unit, in-stock, price range, search, sort, pagination

---

## 🗃 Project Structure (high level)

```
client/                     # Vite React app (deployed on Vercel)
  src/
    assets/                 # new brand SVGs + hero illustration
    components/             # navbar, footer, Home sections, modals, etc.
    hooks/                  # useAuth, useAxiosSecure, useAxiosPublic, useAdmin, useCart
    pages/                  # homepage, all-products, productDetail, cart, auth, about, contact, dashboard/*
    provider/               # AuthProvider (custom JWT auth), CartProvider
    routes/
    utils/                  # productOptions, format, orderStatus, imageBBApi
  vercel.json               # Vercel SPA config
Backend/                    # Express app (single index.js, deployed on Vercel)
  index.js                  # routes + auth + middleware
  scripts/seedAdmin.js      # super admin bootstrap
  vercel.json
```

---

## 🌱 Environment Setup

### Frontend — `client/.env.local` (or Vercel env vars)

```env
VITE_URL=https://aadiswadbackend.vercel.app
VITE_imageBB_CLIENT_API_KEY=YOUR_IMGBB_API_KEY
```

No Firebase keys are needed. See `client/.env.example`.

### Backend — `Backend/.env` (and Vercel project env vars)

```env
PORT=5000
ACCESS_TOKEN=a_long_random_secret_for_jwt
DB_USER=YOUR_ATLAS_USER
DB_PASS=YOUR_ATLAS_PASS

# Optional overrides
MONGODB_URI=mongodb+srv://...
DB_NAME=AadiSwadDB
CLIENT_ORIGINS=http://localhost:5173,https://your-frontend.vercel.app
NODE_ENV=production
```

CORS automatically allows localhost, `CLIENT_ORIGINS`, and `*.vercel.app` deployments.

---

## ▶️ Running Locally

```bash
# backend
cd Backend
npm install
npm start        # or: node index.js

# frontend
cd ../client
npm install
npm run dev
```

---

## 🔑 Auth flow (custom)

1. User registers via `POST /auth/register` (`name`, `email`, `password`, optional `image`) → bcrypt hash stored in `users`, JWT returned.
2. Login via `POST /auth/login` (`email`, `password`) → JWT returned.
3. Frontend stores `token` + `auth_user` in localStorage; axios attaches `Authorization: Bearer <token>`.
4. `GET /auth/me` validates the session on load. `PATCH /auth/password` changes password.
5. Admin/Middleware checks query `users.role` server-side (`verifyToken` + `verifyAdmin`).

### Seeding the super admin

The app has no self-service path to create the first admin. Use the bootstrap script (it writes a bcrypt password hash directly to MongoDB; idempotent):

```bash
cd Backend
SUPER_ADMIN_PASSWORD='your-strong-password' node scripts/seedAdmin.js admin@adi.com "Super Admin"
```

The seeded account logs in through the normal `/login` page with that email + password. Change the password after first login (`PATCH /auth/password`). The script is excluded from Vercel deploys via `.vercelignore`.

---

## 🔌 Core API Endpoints

> Base URL: `https://aadiswadbackend.vercel.app`

### Auth
- `POST /auth/register` → `{ token, user }`
- `POST /auth/login` → `{ token, user }`
- `GET /auth/me` _(auth)_ → `{ user }`
- `PATCH /auth/password` _(auth)_ → `{ message }`

### Users
- `GET /user/:email` _(self/admin)_
- `GET /user/admin/:email` _(self/admin)_ → `{ admin: boolean }`
- `PATCH /user/update/:id` _(self/admin)_ → updated user doc
- `GET /users` _(admin)_ → paginated list, search & role filter (`admin|user`)
- `PUT /user/:id/role` _(admin)_ → `{ modifiedCount, role, user }` (self-change & last-admin removal blocked)

### Products
- `GET /products` → filters: `search, category, status, featured, origin, brand, type, unit, inStock, minPrice, maxPrice, sort, page, limit`
- `GET /products/:id` → single product
- `POST /add-product` _(admin)_
- `PUT /product/:id` _(admin)_ → updated product doc
- `DELETE /product/:id` _(admin)_

### Orders
- `POST /orders` _(auth optional)_ → **guest COD checkout supported** without login; logged-in users get token-derived ownership. Totals, variant prices & stock validated server-side; stock decremented atomically with rollback; returns `{ ok, orderId }`
- `GET /orders/my/:email` _(self/admin)_ → paginated
- `GET /orders/:id` _(owner/admin)_
- `GET /orders` _(admin)_ → search + status + sort + pagination
- `PATCH /orders/:id` _(owner while pending / admin)_ → merge shipping updates (preserves email/note)
- `PATCH /orders/:id/cancel` _(owner/admin, pending only)_ → atomic cancel + restores stock/orderCount
- `PATCH /orders/:id/status` _(admin)_ → validated transition flow; cancelling restores stock
- `DELETE /orders/:id` _(admin)_ → restores stock unless already cancelled

### Reviews
- `POST /review` _(auth)_ → `{ orderId, stars (or rating), text, anonymous, name? }`; requires delivered/completed order owned by user; one review per order
- `GET /reviews` → public safe projection (`name, stars, rating, text, anonymous, createdAt`), newest first

### Admin Analytics
- `GET /admin-stats` _(admin)_ → totals, revenue, status breakdown, daily/monthly series, top products/customers (cancelled orders excluded from revenue)
- `GET /admin/inventory` _(admin)_ → stock summary + per-variant inventory list
- `PATCH /product/:id/stock` _(admin)_ → quickly update one variant's stock `{ label, stock }`
- `GET /admin/sales-report?from=YYYY-MM-DD&to=YYYY-MM-DD` _(admin)_ → sales report: summary KPIs, status mix, daily/monthly series, top products/categories/customers

### Branding & Hero settings
- `GET /settings` _(public)_ → brand name, tagline, logos, hero copy/CTA/media settings (with defaults)
- `PUT /settings` _(admin)_ → update branding & hero settings (admin panel: **ব্র্যান্ডিং ও হিরো** at `/dashboard/branding`)

### Public cart / guest checkout
- `/cart`, `/checkout` and `/order-success` work without an account (Cash on Delivery). Guests only provide name, phone and address (email optional).

### Health
- `GET /health` → `{ ok: true, service: "aadi-swad-api" }`

---

## 🌐 Deployment

### Frontend — Vercel (recommended)
```bash
cd client
npm run build     # verify build
npx vercel --prod # deploy from client/ (config in client/vercel.json)
```
Set `VITE_URL` (and optionally `VITE_imageBB_CLIENT_API_KEY`) in Vercel project env vars, then redeploy. Add the production URL to backend `CLIENT_ORIGINS` if desired (Vercel domains are also allowed automatically).

### Backend — Vercel
```bash
cd Backend
npx vercel --prod
```
Ensure env vars `ACCESS_TOKEN`, `DB_USER`, `DB_PASS`, `NODE_ENV=production`, optional `CLIENT_ORIGINS`, `MONGODB_URI`, `DB_NAME` are configured in Vercel. `index.js` exports the Express app and only calls `app.listen` when run directly.

---

## 🙏 Credits

- Developed by [Sabuj Chowdhury](https://sabuj-chowdhury-portfolio.vercel.app)
- Crafted with ❤️ for real Bangla food lovers
- Icons: `react-icons` • Animations: `motion` • Charts: `recharts` • Dialogs: `@headlessui/react`
- Marquee: `react-fast-marquee`
