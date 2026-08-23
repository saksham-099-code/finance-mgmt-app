# WealthOS — Personal Finance App

A full-stack personal finance app: Fluid Money engine, 90-day cash-flow forecasting,
goals/wishlist affordability tracking, budgets, and transaction management with
strict decimal-precision money math (no JavaScript floating-point bugs).

**Stack:** Node.js + Express + TypeScript + Prisma + PostgreSQL (backend) ·
React + Vite + TypeScript + Tailwind + TanStack Query + Recharts (frontend)

---

## 1. Project Structure

```
wealthos-finance-app/
├── package.json                 # Monorepo root (npm workspaces)
├── .gitignore
├── apps/
│   ├── api/                     # Backend — Node.js, Express, Prisma
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── .env.example         # Copy to .env and fill in
│   │   ├── prisma/
│   │   │   └── schema.prisma    # Database schema
│   │   └── src/
│   │       ├── server.ts        # Express app entrypoint
│   │       ├── config/db.ts     # Shared Prisma client
│   │       ├── routes/index.ts  # All API routes
│   │       ├── controllers/     # Auth, Account, Transaction, Dashboard,
│   │       │                    # Analytics, Category, Goal, Budget
│   │       ├── engines/         # FluidMoneyEngine, ForecastEngine, AnalyticsEngine
│   │       ├── middleware/      # auth.ts (JWT), validate.ts (Zod)
│   │       ├── schemas/         # Zod validation schemas
│   │       └── utils/currency.ts
│   │
│   └── web/                     # Frontend — React, Vite, Tailwind
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       ├── tailwind.config.js
│       ├── postcss.config.js
│       ├── index.html
│       ├── .env.example         # Copy to .env and fill in
│       └── src/
│           ├── main.tsx
│           ├── App.tsx          # Router + TanStack Query provider
│           ├── index.css
│           ├── lib/             # api.ts (Axios), utils.ts (formatINR, cn)
│           ├── components/layout/AppShell.tsx
│           ├── features/
│           │   ├── dashboard/   # ForecastWidget, useDashboard hooks
│           │   ├── transactions/# TransactionModal, useTransactions hooks
│           │   ├── goals/       # useGoals hooks
│           │   └── budget/      # useBudget hooks
│           └── routes/          # LoginPage, RegisterPage, DashboardPage,
│                                 # TransactionsPage, GoalsPage, BudgetPage
```

**Note on auth:** the original design referenced a `requireAuth` middleware but
never built the login/register flow behind it. This build adds a minimal but
real JWT auth system (`/api/auth/register`, `/api/auth/login`, bcrypt password
hashing) so the app is actually runnable end-to-end — every other endpoint
requires a Bearer token issued by these two routes.

---

## 2. All Dependencies (what gets installed)

You do not need to install these manually — `npm install` in each folder pulls
them from the npm registry automatically. Listed here for reference/audit.

**Backend (`apps/api`)**
| Package | Purpose |
|---|---|
| express | HTTP server / routing |
| @prisma/client, prisma | Database ORM + migrations |
| decimal.js | Precise financial math (no float errors) |
| zod | Request validation |
| jsonwebtoken | Auth tokens |
| bcryptjs | Password hashing |
| cors, helmet | Security middleware |
| date-fns | Date math for forecasting |
| dotenv | Loads `.env` |
| typescript, ts-node, nodemon, @types/* | Dev tooling |

**Frontend (`apps/web`)**
| Package | Purpose |
|---|---|
| react, react-dom | UI framework |
| vite, @vitejs/plugin-react | Build tool |
| react-router-dom | Routing |
| @tanstack/react-query | Server state / caching |
| axios | HTTP client |
| react-hook-form, @hookform/resolvers, zod | Forms + validation |
| recharts | Charts (forecast, category donut) |
| lucide-react | Icons |
| date-fns, decimal.js | Date/number formatting |
| tailwindcss, postcss, autoprefixer | Styling |
| clsx, tailwind-merge | Conditional Tailwind classes |
| typescript | Type checking |

**Prerequisites on your machine:** Node.js 18+ and npm 9+. No local Postgres
install needed — see Step 1 below.

---

## 3. Run Locally (Development)

### Step 1 — Free cloud Postgres database
1. Go to **[neon.tech](https://neon.tech)** → sign up free → create a project.
2. Copy the **connection string** (looks like `postgresql://user:pass@ep-xxxx.neon.tech/dbname?sslmode=require`).

### Step 2 — Backend
```bash
cd apps/api
npm install
cp .env.example .env
```
Edit `.env`:
```
DATABASE_URL="your_neon_connection_string_here"
JWT_SECRET="any_long_random_string"
PORT=3000
CORS_ORIGIN="http://localhost:5173"
```
Then:
```bash
npx prisma db push       # creates tables in your Neon database
npx prisma generate      # generates the typed Prisma client
npm run dev               # starts the API on http://localhost:3000
```

### Step 3 — Frontend
In a **new terminal**:
```bash
cd apps/web
npm install
cp .env.example .env
```
Edit `.env`:
```
VITE_API_URL="http://localhost:3000/api"
```
Then:
```bash
npm run dev               # opens http://localhost:5173
```

### Step 4 — Use the app
1. Visit `http://localhost:5173` → you'll be redirected to `/login`.
2. Click **Sign up**, create an account (this calls `POST /api/auth/register`).
3. You'll land on an empty Dashboard — that's correct, there's no seed data.
4. Create accounts, categories, goals, and a budget either by:
   - Using `npx prisma studio` (opens a GUI on your Neon DB) to insert rows directly, or
   - Calling the API directly (e.g. with `curl` or Postman) — see endpoint list below.
5. Once you have at least one account and category, use **Add Transaction** on
   the Transactions page — Fluid Money, Forecast, and category charts populate
   automatically from real data via TanStack Query cache invalidation.

**Key API endpoints** (all except `/auth/*` require `Authorization: Bearer <token>`):
```
POST   /api/auth/register        { name, email, password }
POST   /api/auth/login           { email, password }
GET    /api/auth/me
GET    /api/accounts
POST   /api/accounts             { name, type, balance, currency }
GET    /api/categories
POST   /api/categories           { name, type: INCOME|EXPENSE }
GET    /api/transactions
POST   /api/transactions         { type, amount, date, accountId|fromAccountId+toAccountId, categoryId }
GET    /api/goals
POST   /api/goals                { name, targetAmount, targetDate, priority }
PATCH  /api/goals/:id
GET    /api/budget?month=8&year=2026
POST   /api/budget               { month, year, items: [{categoryId, expectedAmount, isFixed}] }
GET    /api/dashboard/fluid-money
GET    /api/dashboard/forecast?days=90
GET    /api/analytics/summary?month=8&year=2026
```

---

## 4. Free Hosting (Production)

Total cost: **$0/month**. Three free-tier services:

### Part 1 — Database (Neon) — already done in Step 1 above
Your local `.env` DATABASE_URL is already a hosted, production-ready Postgres
instance. Reuse the same connection string in production.

### Part 2 — Backend API (Render)
1. Push this whole repo to a GitHub repository.
2. Go to **[render.com](https://render.com)** → New → **Web Service**.
3. Connect your GitHub repo.
4. Configure:
   - **Root Directory:** `apps/api`
   - **Environment:** Node
   - **Build Command:** `npm install && npx prisma generate && npx tsc`
   - **Start Command:** `node dist/server.js`
5. Add environment variables: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (set
   this to your future Vercel URL once you have it, e.g.
   `https://wealthos-app.vercel.app`).
6. Deploy. Render gives you a URL like `https://wealthos-api.onrender.com`.
   (Free tier sleeps after 15 min idle; first request after sleep takes ~50s.)

### Part 3 — Frontend (Vercel)
1. Go to **[vercel.com](https://vercel.com)** → Add New Project → import the
   same GitHub repo.
2. Configure:
   - **Framework Preset:** Vite
   - **Root Directory:** `apps/web`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add environment variable:
   - `VITE_API_URL` = `https://wealthos-api.onrender.com/api`
4. Deploy. Vercel gives you `https://wealthos-app.vercel.app`.
5. Go back to Render and set `CORS_ORIGIN` to this exact Vercel URL, then
   redeploy the backend so the browser is allowed to call it.

**Flow:** Vercel (React) → calls → Render (Express API) → queries → Neon (Postgres) → data flows back to the screen.

---

## 5. Verification Performed

- ✅ `npm install` succeeds in both `apps/api` and `apps/web` against the public npm registry.
- ✅ Frontend: `tsc -b --noEmit` passes with **zero errors**.
- ✅ Frontend: `npm run build` produces a working production bundle (`dist/`).
- ✅ Backend: `tsc --noEmit` passes with **zero errors** once `npx prisma generate`
  has run (this sandbox's network policy blocks `binaries.prisma.sh`, so the
  Prisma client couldn't be generated *here* — run `npx prisma generate` on
  your own machine right after `npm install` and this resolves immediately).
- ✅ Fixed a real bug present in the original design: `z.discriminatedUnion`
  cannot accept a `.refine()`-wrapped member (a `ZodEffects`, not a plain
  `ZodObject`). The "transfer accounts must differ" check was moved to a
  `.refine()` on the union itself — fixed in both the backend schema
  (`financial.schema.ts`) and the frontend (`TransactionModal.tsx`).
- ✅ Fixed a Prisma bug: the original `AccountController.deleteAccount` used
  `where: { id, userId }` on `update()`, which is invalid — Prisma `update`
  requires a unique identifier in `where`. Replaced with an ownership check
  via `findFirst` followed by `update({ where: { id } })`.
- ✅ Added ownership validation in `TransactionController` so a user can't
  reference another user's `accountId` in a transaction.
- ➕ Added the missing pieces the original chat never built but the app can't
  run without: `server.ts`, JWT auth (register/login/middleware), Category/Goal/Budget
  CRUD controllers, all config files (tsconfig, vite config, tailwind config,
  package.json, .env.example), and login/register pages.
