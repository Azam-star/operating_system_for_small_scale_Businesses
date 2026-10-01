import Link from "next/link";

import { SalesAreaChart } from "@/components/charts";
import { Badge, EmptyState } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { data: profile },
    { data: invoices },
    { data: products },
  ] = await Promise.all([
    supabase.from("profiles").select("business_name").single(),
    supabase
      .from("invoices")
      .select(
        "id, number, total, status, issued_at, customer:customers(name)"
      )
      .order("issued_at", { ascending: false })
      .limit(300),
    supabase
      .from("products")
      .select("id, name, stock_qty, unit, low_stock_threshold")
      .order("stock_qty", { ascending: true })
      .limit(50),
  ]);

  const list = invoices ?? [];
  const prods = products ?? [];

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + "01";

  const todaysSales = list
    .filter((inv) => inv.status === "paid" && inv.issued_at.slice(0, 10) === today)
    .reduce((s, inv) => s + Number(inv.total), 0);
  const mtdSales = list
    .filter((inv) => inv.status === "paid" && inv.issued_at.slice(0, 10) >= monthStart)
    .reduce((s, inv) => s + Number(inv.total), 0);
  const outstanding = list
    .filter((inv) => inv.status === "unpaid")
    .reduce((s, inv) => s + Number(inv.total), 0);
  const unpaidCount = list.filter((inv) => inv.status === "unpaid").length;
  const lowStock = prods.filter(
    (p) => Number(p.stock_qty) <= Number(p.low_stock_threshold)
  );

  // Last 14 days series
  const days: { day: string; label: string; total: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({
      day: key,
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      total: list
        .filter((inv) => inv.status === "paid" && inv.issued_at.slice(0, 10) === key)
        .reduce((s, inv) => s + Number(inv.total), 0),
    });
  }

  const recent = list.slice(0, 6);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-bold text-slate-900">
          {profile?.business_name ?? "Dashboard"}
        </h1>
        <p className="text-sm text-slate-500">
          Today · {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Today's sales" value={formatMoney(todaysSales)} accent="blue" />
        <KpiCard label="This month" value={formatMoney(mtdSales)} accent="emerald" />
        <KpiCard
          label="Outstanding dues"
          value={formatMoney(outstanding)}
          sub={`${unpaidCount} unpaid invoice${unpaidCount === 1 ? "" : "s"}`}
          accent="amber"
          href="/invoices?status=unpaid"
        />
        <KpiCard
          label="Low stock items"
          value={String(lowStock.length)}
          sub={lowStock.length ? "needs restocking" : "all good"}
          accent="rose"
          href="/inventory"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="dos-card lg:col-span-2 p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Sales · last 14 days
          </h2>
          <SalesAreaChart data={days} />
        </section>

        <section className="dos-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Low stock</h2>
            <Link href="/inventory" className="text-xs font-medium text-blue-700 hover:underline">
              View all
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Everything is well stocked. 🎉
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="truncate pr-2 text-slate-700">{p.name}</span>
                  <span className="shrink-0 font-medium text-rose-600">
                    {Number(p.stock_qty)} {p.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="dos-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Recent invoices</h2>
          <Link href="/invoices" className="text-xs font-medium text-blue-700 hover:underline">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            title="No invoices yet"
            hint="Create your first invoice from the Billing page."
            action={
              <Link href="/billing" className="dos-btn dos-btn-primary mt-2">
                Go to Billing
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-2 pr-3 font-medium">Invoice</th>
                  <th className="pb-2 pr-3 font-medium">Customer</th>
                  <th className="pb-2 pr-3 font-medium">Date</th>
                  <th className="pb-2 pr-3 font-medium">Status</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="py-2 pr-3">
                      <Link href={`/invoices/${inv.id}`} className="font-medium text-blue-700 hover:underline">
                        {inv.number}
                      </Link>
                    </td>
                    <td className="py-2 pr-3 text-slate-600">
                      {customerLabel(inv.customer)}
                    </td>
                    <td className="py-2 pr-3 text-slate-500">
                      {inv.issued_at.slice(0, 10)}
                    </td>
                    <td className="py-2 pr-3">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="py-2 text-right font-medium">
                      {formatMoney(Number(inv.total))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  accent,
  href,
}: {
  label: string;
  value: string;
  sub?: string;
  accent: "blue" | "emerald" | "amber" | "rose";
  href?: string;
}) {
  const accents: Record<string, string> = {
    blue: "border-l-blue-500",
    emerald: "border-l-emerald-500",
    amber: "border-l-amber-500",
    rose: "border-l-rose-500",
  };
  const body = (
    <div className={`dos-card border-l-4 p-4 ${accents[accent]}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-slate-500">{sub}</p> : null}
    </div>
  );
  return href ? (
    <Link href={href} className="block transition-shadow hover:shadow-md">
      {body}
    </Link>
  ) : (
    body
  );
}

function customerLabel(
  customer: unknown
): string {
  // Supabase many-to-one embeds can arrive as an object or a one-element array.
  if (Array.isArray(customer)) {
    return customer[0]?.name ?? "Walk-in";
  }
  if (customer && typeof customer === "object" && "name" in customer) {
    return String((customer as { name: string }).name) || "Walk-in";
  }
  return "Walk-in";
}

function StatusBadge({ status }: { status: string }) {
  if (status === "paid") return <Badge tone="green">Paid</Badge>;
  if (status === "void") return <Badge tone="slate">Void</Badge>;
  return <Badge tone="amber">Unpaid</Badge>;
}
