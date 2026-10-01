-- ============================================================
-- DOS — Digital Operation System (POC)
-- Supabase schema + seed data
--
-- HOW TO RUN
--   Step 1: Create tables & policies  -> paste everything ABOVE the
--           "SEED DATA" marker into Supabase SQL Editor and run.
--   Step 2: Create the demo user in Authentication > Users
--           (email: demo@dos.app, any password, confirm it).
--   Step 3: Log in once at /login in the app, then paste everything
--           BELOW the marker into the SQL Editor and run to load
--           demo products, customers and 60 days of invoices.
-- ============================================================

-- ---------- Tables ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  business_name text not null default 'My Business',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  sku text,
  category text,
  unit text not null default 'pcs',
  cost_price numeric(12, 2) not null default 0,
  sell_price numeric(12, 2) not null default 0,
  stock_qty numeric(12, 2) not null default 0,
  low_stock_threshold numeric(12, 2) not null default 5,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  change_qty numeric(12, 2) not null,
  reason text not null,
  ref_invoice_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  number text not null,
  customer_id uuid references public.customers (id) on delete set null,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid', 'void')),
  subtotal numeric(12, 2) not null default 0,
  discount numeric(12, 2) not null default 0,
  tax_percent numeric(5, 2) not null default 0,
  tax_amount numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, number)
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  qty numeric(12, 2) not null,
  unit_price numeric(12, 2) not null,
  line_total numeric(12, 2) not null
);

create index if not exists idx_products_user on public.products (user_id);
create index if not exists idx_stock_movements_product on public.stock_movements (product_id);
create index if not exists idx_invoices_user_issued on public.invoices (user_id, issued_at);
create index if not exists idx_invoice_items_invoice on public.invoice_items (invoice_id);

-- ---------- Row Level Security (POC level) ----------

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;
alter table public.customers enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;

create policy "profiles_owner_all" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "products_owner_all" on public.products
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "stock_movements_owner_all" on public.stock_movements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "customers_owner_all" on public.customers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "invoices_owner_all" on public.invoices
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "invoice_items_owner_all" on public.invoice_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- SEED DATA — run AFTER creating the demo user and logging in
-- once at /login. Safe to re-run: it skips if data already exists.
-- ============================================================

do $$
declare
  v_uid uuid;
  v_count int;
  v_rec record;
  v_pid uuid;
  v_cid uuid;
  v_iid uuid;
  v_ids uuid[];
  v_prices numeric[];
  v_n_prods int;
  v_day int;
  v_seq int := 0;
  v_n_inv int;
  v_k int;
  v_j int;
  v_n_items int;
  v_qty numeric;
  v_price numeric;
  v_sub numeric;
  v_disc numeric;
  v_taxp numeric;
  v_taxa numeric;
  v_total numeric;
  v_status text;
  v_paid_pct int;
  v_issued timestamptz;
begin
  select id into v_uid from auth.users where email = 'demo@dos.app' limit 1;
  if v_uid is null then
    raise exception 'Demo user demo@dos.app not found. Create it in Supabase Auth first.';
  end if;

  -- Guard: only seed once
  select count(*) into v_count from public.products where user_id = v_uid;
  if v_count > 0 then
    raise notice 'Seed skipped: data already exists for demo user.';
    return;
  end if;

  insert into public.profiles (id, business_name)
  values (v_uid, 'Sundara Traders')
  on conflict (id) do update set business_name = excluded.business_name;

  -- ---------- Products ----------
  for v_rec in
    select * from (values
      ('Basmati Rice 5kg',      'GRN-001', 'Grocery',       'bag',    420.00, 549.00, 40, 10),
      ('Sunflower Oil 1L',      'GRN-002', 'Grocery',       'bottle',  95.00, 139.00, 55, 15),
      ('Wheat Flour 10kg',      'GRN-003', 'Grocery',       'bag',    280.00, 379.00, 30, 10),
      ('Sugar 1kg',             'GRN-004', 'Grocery',       'kg',      42.00,  54.00, 80, 20),
      ('Tea Powder 500g',       'GRN-005', 'Grocery',       'pkt',    180.00, 245.00, 45, 10),
      ('Instant Coffee 200g',   'GRN-006', 'Grocery',       'jar',    290.00, 380.00,  4, 10),
      ('Detergent Powder 1kg',  'HOM-001', 'Household',     'pkt',     98.00, 135.00, 60, 15),
      ('Dishwash Bar 3pk',      'HOM-002', 'Household',     'pkt',     45.00,  65.00,  3, 10),
      ('Floor Cleaner 1L',      'HOM-003', 'Household',     'bottle', 110.00, 160.00, 25, 10),
      ('Toothpaste 150g',       'PC-001',  'Personal Care', 'tube',    85.00, 115.00, 40, 10),
      ('Shampoo 340ml',         'PC-002',  'Personal Care', 'bottle', 195.00, 265.00, 22,  8),
      ('Soap Pack 4x100g',      'PC-003',  'Personal Care', 'pkt',    120.00, 156.00, 50, 12),
      ('LED Bulb 9W',           'HW-001',  'Hardware',      'pcs',     55.00,  99.00, 65, 20),
      ('Extension Cord 4m',     'HW-002',  'Hardware',      'pcs',    130.00, 199.00, 12,  6),
      ('AA Batteries 4pk',      'HW-003',  'Hardware',      'pkt',     48.00,  79.00,  2, 10),
      ('Steel Water Bottle 1L', 'HW-004',  'Hardware',      'pcs',    240.00, 349.00, 18,  6),
      ('Notebook 200pg',        'ST-001',  'Stationery',    'pcs',     35.00,  60.00, 90, 25),
      ('Ball Pen Blue 10pk',    'ST-002',  'Stationery',    'pkt',     40.00,  70.00, 70, 15),
      ('A4 Copier Paper 500sh', 'ST-003',  'Stationery',    'ream',   210.00, 295.00, 28, 10),
      ('Mop with Refill',       'HOM-004', 'Household',     'pcs',    165.00, 249.00, 14,  5)
    ) as t(name, sku, category, unit, cost_price, sell_price, stock_qty, low_stock_threshold)
  loop
    insert into public.products
      (user_id, name, sku, category, unit, cost_price, sell_price, stock_qty, low_stock_threshold)
    values
      (v_uid, v_rec.name, v_rec.sku, v_rec.category, v_rec.unit,
       v_rec.cost_price, v_rec.sell_price,
       -- jitter so some rows sit near/below their threshold
       greatest(0, v_rec.stock_qty + floor(random() * 7 - 3)),
       v_rec.low_stock_threshold)
    returning id into v_pid;
  end loop;

  -- ---------- Customers ----------
  for v_rec in
    select * from (values
      ('Ravi Kumar',      '+91 98450 11223', 'Regular, buys groceries monthly'),
      ('Meena Sharma',    '+91 99860 44556', null),
      ('Anil Deshmukh',   '+91 99001 77889', 'Prefers credit, pays on the 1st'),
      ('Fatima Begum',    '+91 97390 33445', null),
      ('Joseph Thomas',   '+91 96320 55667', 'Bulk stationery orders for his coaching class'),
      ('Priya Nair',      '+91 95350 88990', null),
      ('Suresh Patil',    '+91 94480 66778', 'Pays by UPI mostly'),
      ('Lakshmi Iyer',    '+91 93450 22110', null),
      ('Vikram Singh',    '+91 92410 99887', 'New customer'),
      ('Deepa Rao',       '+91 91480 44332', null)
    ) as t(name, phone, notes)
  loop
    insert into public.customers (user_id, name, phone, notes, created_at)
    values (v_uid, v_rec.name, v_rec.phone, v_rec.notes,
            now() - (random() * interval '55 days'))
    returning id into v_cid;
  end loop;

  -- ---------- Invoices: last 60 days + today ----------
  select coalesce(array_agg(id), '{}'), coalesce(array_agg(sell_price), '{}'), count(*)
    into v_ids, v_prices, v_n_prods
  from public.products where user_id = v_uid;

  for v_day in -60..0 loop
    -- some days the shop was closed / no sales
    if v_day < 0 and random() < 0.25 then
      continue;
    end if;

    if v_day = 0 then
      v_n_inv := 1 + floor(random() * 2);   -- today: a couple of invoices
    else
      v_n_inv := 1 + floor(random() * 3);   -- 1-3 per day
    end if;

    for v_k in 1..v_n_inv loop
      v_sub := 0;
      v_n_items := 1 + floor(random() * 4);

      -- build item list first so subtotal is known before inserting the invoice
      create temp table tmp_items on commit drop as
        with picked as (
          select
            v_ids[(1 + floor(random() * v_n_prods))::int] as pid,
            1 + floor(random() * 3) as qty
          from generate_series(1, v_n_items)
        )
        select p.id as product_id, p.name as product_name,
               picked.qty, p.sell_price,
               round((picked.qty * p.sell_price)::numeric, 2) as line_total
        from picked
        join public.products p on p.id = picked.pid
        where p.user_id = v_uid;

      select coalesce(sum(line_total), 0) into v_sub from tmp_items;
      if v_sub <= 0 then
        continue;
      end if;

      if random() < 0.12 then
        v_disc := round((v_sub * (0.05 + random() * 0.1))::numeric, 2);
      else
        v_disc := 0;
      end if;
      v_taxp := 5;
      v_taxa := round(((v_sub - v_disc) * v_taxp / 100)::numeric, 2);
      v_total := round((v_sub - v_disc + v_taxa)::numeric, 2);

      if v_day >= -4 then
        v_paid_pct := 45;
      else
        v_paid_pct := 88;
      end if;
      if random() * 100 < v_paid_pct then
        v_status := 'paid';
      else
        v_status := 'unpaid';
      end if;

      v_issued := (current_date + v_day)::timestamptz
                  + (9 + random() * 9) * interval '1 hour';

      v_seq := v_seq + 1;
      insert into public.invoices
        (user_id, number, customer_id, status, subtotal, discount,
         tax_percent, tax_amount, total, issued_at)
      values
        (v_uid, 'INV-' || lpad(v_seq::text, 4, '0'),
         -- ~70% walk-in, otherwise a random seeded customer
         case when random() < 0.7 then null
              else (select id from public.customers
                    where user_id = v_uid
                    order by random() limit 1) end,
         v_status, v_sub, v_disc, v_taxp, v_taxa, v_total, v_issued)
      returning id into v_iid;

      insert into public.invoice_items
        (user_id, invoice_id, product_id, product_name, qty, unit_price, line_total)
      select v_uid, v_iid, product_id, product_name, qty, sell_price, line_total
      from tmp_items;

      drop table tmp_items;
    end loop;
  end loop;

  raise notice 'Seed complete: % invoices for demo@dos.app.', v_seq;
end;
$$;
