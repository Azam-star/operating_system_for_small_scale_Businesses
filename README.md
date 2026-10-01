<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:020617,50:172554,100:2563eb&height=230&section=header&text=DOS%20%E2%80%94%20Digital%20Operation%20System&fontSize=38&fontColor=ffffff&animation=twinkling&fontAlignY=38&desc=Run%20Your%20Small%20Business%20Operations%20in%20One%20Place&descAlignY=62&descSize=17&descColor=bfdbfe" width="100%"/>

<br>

# 🏪 DOS — Digital Operation System (POC)

### Inventory. Billing. Customers. Reports. One login.

A proof-of-concept web app that helps a small business — a shop or service — run its daily operations digitally, all behind a single demo login.

<br>

![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-FF6384?style=for-the-badge)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

</div>

---

## 🧩 What is DOS?

Most small businesses still track inventory in a notebook, send bills on paper, and have no real visibility into which customers owe money or which products are about to run out.

**DOS** brings all of that into one lightweight, self-hosted web app: a dashboard, inventory tracking, a POS-lite billing flow, customer records, and reports — built to be simple enough for a single-owner shop to actually use.

---

## ⚙️ Stack

| Layer | Technology |
|---|---|
| 🖥️ Frontend | Next.js (App Router) + TypeScript |
| 🎨 Styling & Charts | Tailwind CSS + Recharts |
| 🗄️ Backend | Supabase (Postgres + Auth, free tier) |

---

## ✨ Features

| Module | What it does |
|---|---|
| 📊 **Dashboard** | Today's & month-to-date sales, outstanding dues, low-stock alerts, 14-day sales chart, recent invoices |
| 📦 **Inventory** | Product CRUD, stock adjustments (restock / damage / return / correction) with movement log, low-stock highlighting |
| 🧾 **Billing** | POS-lite flow: search products → build cart → customer or walk-in → discount & tax → save (stock auto-deducted) |
| 📄 **Invoices** | List with status filters, printable invoice detail, mark-as-paid |
| 👥 **Customers** | Customer CRUD, per-customer spend, dues and purchase history |
| 📈 **Reports** | 30-day daily sales, top products by revenue, month-over-month comparison, dues summary |

---

## 🚀 Quick Start

### 1️⃣ Supabase setup *(one-time, ~5 minutes)*

1. Create a free project at [supabase.com](https://supabase.com)
2. Open **SQL Editor** and run everything in `supabase/schema.sql` **above** the `SEED DATA` marker (tables, indexes, RLS policies)
3. Under **Authentication → Users**, add a user:
   - email: `demo@dos.app`
   - password: anything you like
   - check **Auto Confirm User**
4. Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

*(both values come from Supabase → Project Settings → API)*

### 2️⃣ Run the app

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with the demo user.

### 3️⃣ Seed demo data

After logging in once, go back to the Supabase **SQL Editor**, and run everything in `supabase/schema.sql` **below** the `SEED DATA` marker. This loads:

- 📦 20 products (a few intentionally low on stock)
- 👥 10 customers with notes
- 🧾 ~130 invoices spread over the last 60 days (~70% paid mix, with some recent unpaid dues so the dashboard looks alive)

> The seed is safe to re-run — it skips automatically if data already exists.

---

## 📜 Scripts

```bash
npm run dev        # start dev server
npm run build       # production build
npm run typecheck   # tsc --noEmit
```

---

## 📁 Project Structure

```text
operating_system_for_small_scale_Businesses/
│
├── app/                              # Next.js App Router pages
├── components/                       # UI components
├── lib/                              # Helpers (format.ts, constants.ts, etc.)
├── supabase/                         # schema.sql (tables, RLS, seed data)
├── .env.example
├── middleware.ts
├── CresIgnite-DOS-Animated.pptx      # Presentation deck
├── Digital-Operation-System-POC.docx # POC writeup
└── README.md
```

---

## ⚠️ POC Scope Notes

This is a proof of concept, not a production-ready system — a few deliberate simplifications:

- 🔒 RLS is kept simple (`auth.uid() = user_id` on every table) — fine for a single-owner demo, not a full production security review
- 🚫 No payment gateway, GST/tax filing, barcode scanning, offline mode, or multi-tenant isolation — all noted as future work
- 💰 Currency is formatted as **INR** via `lib/format.ts` — change it there if needed
- 📊 Default tax rate lives in `lib/constants.ts` (`TAX_PERCENT`)

---

## 🔮 Future Work

- [ ] 💳 Payment gateway integration
- [ ] 🧾 GST / tax filing support
- [ ] 📷 Barcode scanning for billing
- [ ] 📴 Offline mode
- [ ] 🏢 Multi-tenant isolation for multiple businesses
- [ ] 📱 Mobile-responsive POS view

---

## 👨‍💻 Author

<div align="center">

## Shaik Abdullah Azam

**B.Tech Artificial Intelligence Student**

AI • Full-Stack Development • Data Science

<br>

<a href="https://github.com/Azam-star">
<img src="https://img.shields.io/badge/GitHub-Azam--star-181717?style=for-the-badge&logo=github&logoColor=white"/>
</a>

</div>

---

## ⭐ Support

If you found this project interesting:

⭐ Star the repository
🍴 Fork it
🐛 Open an issue
💡 Suggest an improvement

---

<div align="center">

**One login. Every operation. Built for small businesses.**

<br>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2563eb,50:172554,100:020617&height=120&section=footer" width="100%"/>

</div>
