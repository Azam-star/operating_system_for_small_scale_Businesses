import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: customer }, { data: invoices }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).single(),
    supabase
      .from("invoices")
      .select("id, number, total, status, issued_at")
      .eq("customer_id", id)
      .order("issued_at", { ascending: false })
      .limit(100),
  ]);

  if (!customer) notFound();

  const rows = invoices ?? [];
  const totalSpend = rows
    .filter((i) => i.status !== "void")
    .reduce((s, i) => s + Number(i.total), 0);
  const dues = rows
    .filter((i) => i.status === "unpaid")
    .reduce((s, i) => s + Number(i.total), 0);

  return (
    <div className="space-y-5">
      <Link href="/customers" className="inline-block text-sm font-medium text-blue-700 hover:underline">
        ← Back to customers
      </Link>

      <header className="dos-card p-5">
        <h1 className="text-lg font-bold text-slate-900">{customer.name}</h1>
        <p className="text-sm text-slate-500">
          {customer.phone ?? "no phone"}
          {customer.notes ? ` · ${customer.notes}` : ""}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Total spend" value={formatMoney(totalSpend)} />
          <Stat label="Outstanding dues" value={formatMoney(dues)} />
          <Stat label="Invoices" value={String(rows.length)} />
        </div>
      </header>

      <section className="dos-card p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Purchase history</h2>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No invoices for this customer yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-2 pr-3 font-medium">Invoice</th>
                  <th className="pb-2 pr-3 font-medium">Date</th>
                  <th className="pb-2 pr-3 font-medium">Status</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="py-2 pr-3">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        {inv.number}
                      </Link>
                    </td>
                    <td className="py-2 pr-3 text-slate-500">{inv.issued_at.slice(0, 10)}</td>
                    <td className="py-2 pr-3">
                      {inv.status === "paid" ? (
                        <Badge tone="green">Paid</Badge>
                      ) : inv.status === "void" ? (
                        <Badge tone="slate">Void</Badge>
                      ) : (
                        <Badge tone="amber">Unpaid</Badge>
                      )}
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-bold text-slate-900">{value}</p>
    </div>
  );
}
