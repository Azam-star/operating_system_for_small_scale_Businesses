import Link from "next/link";

import { Badge, EmptyState } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

import MarkPaidButton from "./mark-paid-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Invoices" };

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q } = await searchParams;
  const query = (q ?? "").trim();

  const supabase = await createClient();

  let dbQuery = supabase
    .from("invoices")
    .select("id, number, total, status, issued_at, customer:customers(name)")
    .order("issued_at", { ascending: false })
    .limit(200);

  if (status === "paid" || status === "unpaid") {
    dbQuery = dbQuery.eq("status", status);
  }
  if (query) {
    dbQuery = dbQuery.ilike("number", `%${query}%`);
  }

  const { data: invoices } = await dbQuery;
  const rows = invoices ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Invoices</h1>
          <p className="text-sm text-slate-500">{rows.length} shown</p>
        </div>
        <Link href="/billing" className="dos-btn dos-btn-primary">
          + New invoice
        </Link>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "", label: "All" },
          { key: "unpaid", label: "Unpaid" },
          { key: "paid", label: "Paid" },
        ].map((f) => {
          const href = f.key ? `/invoices?status=${f.key}` : "/invoices";
          const active = (status ?? "") === f.key;
          return (
            <Link
              key={f.label}
              href={href}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset ${
                active
                  ? "bg-blue-700 text-white ring-blue-700"
                  : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <div className="dos-card">
          <EmptyState
            title="No invoices found"
            hint="Create one from the Billing page, or clear the filters."
          />
        </div>
      ) : (
        <div className="dos-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/invoices/${inv.id}`}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      {inv.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {customerLabel(inv.customer)}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {inv.issued_at.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3">
                    {inv.status === "paid" ? (
                      <Badge tone="green">Paid</Badge>
                    ) : inv.status === "void" ? (
                      <Badge tone="slate">Void</Badge>
                    ) : (
                      <Badge tone="amber">Unpaid</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-900">
                    {formatMoney(Number(inv.total))}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {inv.status === "unpaid" ? <MarkPaidButton invoiceId={inv.id} /> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function customerLabel(customer: unknown): string {
  // Supabase many-to-one embeds can arrive as an object or a one-element array.
  if (Array.isArray(customer)) {
    return customer[0]?.name ?? "Walk-in";
  }
  if (customer && typeof customer === "object" && "name" in customer) {
    return String((customer as { name: string }).name) || "Walk-in";
  }
  return "Walk-in";
}
