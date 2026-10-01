import { SalesBarChart } from "@/components/charts";
import { formatMoney, formatMoneyNoDecimals } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports" };

export default async function ReportsPage() {
  const supabase = await createClient();

  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, total, status, issued_at, items:invoice_items ( product_name, qty, line_total )")
    .order("issued_at", { ascending: false })
    .limit(500);

  const rows = invoices ?? [];
  const paid = rows.filter((inv) => inv.status === "paid");

  // ----- 30-day daily sales -----
  const days: { label: string; total: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      total: paid
        .filter((inv) => inv.issued_at.slice(0, 10) === key)
        .reduce((s, inv) => s + Number(inv.total), 0),
    });
  }

  // ----- Top products by revenue (last 30 days) -----
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  const cutoffKey = cutoff.toISOString().slice(0, 10);

  const productTotals = new Map<string, { name: string; revenue: number; qty: number }>();
  for (const inv of paid) {
    if (inv.issued_at.slice(0, 10) < cutoffKey) continue;
    for (const item of inv.items ?? []) {
      const key = item.product_name;
      const prev = productTotals.get(key) ?? { name: key, revenue: 0, qty: 0 };
      prev.revenue += Number(item.line_total);
      prev.qty += Number(item.qty);
      productTotals.set(key, prev);
    }
  }
  const topProducts = [...productTotals.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  // ----- Month comparison -----
  const now = new Date();
  const thisMonthKey = now.toISOString().slice(0, 7);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = lastMonthDate.toISOString().slice(0, 7);

  const thisMonthTotal = paid
    .filter((inv) => inv.issued_at.slice(0, 7) === thisMonthKey)
    .reduce((s, inv) => s + Number(inv.total), 0);
  const lastMonthTotal = paid
    .filter((inv) => inv.issued_at.slice(0, 7) === lastMonthKey)
    .reduce((s, inv) => s + Number(inv.total), 0);

  const delta =
    lastMonthTotal > 0
      ? Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100)
      : null;

  const unpaid = rows.filter((inv) => inv.status === "unpaid");
  const duesTotal = unpaid.reduce((s, inv) => s + Number(inv.total), 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-bold text-slate-900">Reports</h1>
        <p className="text-sm text-slate-500">
          How the business is doing — paid invoices only.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="dos-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            This month
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatMoney(thisMonthTotal)}
          </p>
          {delta !== null ? (
            <p
              className={`mt-0.5 text-xs font-medium ${
                delta >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}% vs last month
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-400">No last-month data</p>
          )}
        </div>
        <div className="dos-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Last month
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatMoney(lastMonthTotal)}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">for comparison</p>
        </div>
        <div className="dos-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Outstanding dues
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatMoney(duesTotal)}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            across {unpaid.length} unpaid invoice{unpaid.length === 1 ? "" : "s"}
          </p>
        </div>
      </section>

      <section className="dos-card p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Daily sales · last 30 days
        </h2>
        <SalesBarChart data={days} />
      </section>

      <section className="dos-card p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Top products · last 30 days
        </h2>
        {topProducts.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No sales in the last 30 days yet.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="pb-2 font-medium">#</th>
                <th className="pb-2 font-medium">Product</th>
                <th className="pb-2 text-right font-medium">Units sold</th>
                <th className="pb-2 text-right font-medium">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topProducts.map((p, i) => (
                <tr key={p.name}>
                  <td className="py-2 text-slate-400">{i + 1}</td>
                  <td className="py-2 font-medium text-slate-800">{p.name}</td>
                  <td className="py-2 text-right text-slate-600">{p.qty}</td>
                  <td className="py-2 text-right font-medium text-slate-900">
                    {formatMoney(p.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
