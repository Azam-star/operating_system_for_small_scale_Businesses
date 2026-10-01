# DOS — Digital Operation System (POC)

A proof-of-concept web app that helps a small business (shop or service) run daily
operations digitally: **inventory, billing, customers and reports** in one place,
behind a single demo login.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + Recharts
- Supabase (Postgres + Auth, free tier)

## Features

| Module | What it does |
|---|---|
| Dashboard | Today's & month-to-date sales, outstanding dues, low-stock alerts, 14-day sales chart, recent invoices |
| Inventory | Product CRUD, stock adjustments (restock / damage / return / correction) with movement log, low-stock highlighting |
| Billing | POS-lite flow: search products → build cart → customer or walk-in → discount & tax → save (stock auto-deducted) |
| Invoices | List with status filters, printable invoice detail, mark-as-paid |
| Customers | Customer CRUD, per-customer spend, dues and purchase history |
| Reports | 30-day daily sales, top products by revenue, month-over-month comparison, dues summary |

## Quick start

### 1. Supabase (one-time, ~5 minutes)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and paste/run everything in `supabase/schema.sql`
   **above** the `SEED DATA` marker (tables, indexes, RLS policies).
3. Under **Authentication → Users**, add a user:
   - email: `demo@dos.app`
   - password: anything you like
   - check **Auto Confirm User**
4. Copy `.env.example` to `.env.local` and fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```
   (both from Supabase → Project Settings → API)

### 2. Run the app

```bash
npm install
npm run dev
```

Open http://localhost:3000 and log in with the demo user.

### 3. Seed demo data

After logging in once, go back to the Supabase **SQL Editor**, paste and run
everything in `supabase/schema.sql` **below** the `SEED DATA` marker. This loads:

- 20 products (a few intentionally low on stock)
- 10 customers with notes
- ~130 invoices spread over the last 60 days (~70% paid mix, some recent unpaid
  dues so dashboards look alive)

The seed is safe to re-run — it skips if data already exists.

## Scripts

```bash
npm run dev        # start dev server
npm run build      # production build
npm run typecheck  # tsc --noEmit
```

## POC scope notes

- RLS is deliberately simple (`auth.uid() = user_id` on every table) — fine for a
  single-owner demo, not a full production security review.
- No payment gateway, tax filing (GST), barcode scanning, offline mode or
  multi-tenant isolation — all noted as future work.
- Currency is formatted as INR via `lib/format.ts`; change it there.
- Default tax rate lives in `lib/constants.ts` (`TAX_PERCENT`).
