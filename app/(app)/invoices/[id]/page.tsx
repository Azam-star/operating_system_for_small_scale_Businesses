import Link from "next/link";
import { notFound } from "next/navigation";

import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

import MarkPaidButton from "../mark-paid-button";
import PrintButton from "./print-button";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: invoice }, { data: profile }] = await Promise.all([
    supabase
      .from("invoices")
      .select(
        `*,
         customer:customers ( id, name, phone ),
         items:invoice_items ( id, product_name, qty, unit_price, line_total )`
      )
      .eq("id", id)
      .single(),
    supabase.from("profiles").select("business_name").single(),
  ]);

  if (!invoice) notFound();

  const items = invoice.items ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="no-print flex items-center justify-between">
        <Link href="/invoices" className="text-sm font-medium text-blue-700 hover:underline">
          ← Back to invoices
        </Link>
        <div className="flex items-center gap-2">
          {invoice.status === "unpaid" ? (
            <MarkPaidButton
              invoiceId={invoice.id}
              className="dos-btn dos-btn-secondary text-xs"
            />
          ) : null}
          <PrintButton />
        </div>
      </div>

      <article className="dos-card p-6">
        <header className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {profile?.business_name ?? "My Business"}
            </h1>
            <p className="text-xs text-slate-400">Invoice</p>
          </div>
          <div className="text-right">
            <p className="font-semibold text-slate-900">{invoice.number}</p>
            <p className="text-xs text-slate-500">
              {invoice.issued_at.slice(0, 10)}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-600">
              {invoice.status === "paid" ? "PAID" : "UNPAID"}
            </p>
          </div>
        </header>

        <section className="py-4 text-sm">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">
            Billed to
          </p>
          <p className="font-medium text-slate-800">
            {invoice.customer?.name ?? "Walk-in customer"}
          </p>
          {invoice.customer?.phone ? (
            <p className="text-slate-500">{invoice.customer.phone}</p>
          ) : null}
        </section>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="pb-2 font-medium">Item</th>
              <th className="pb-2 text-right font-medium">Qty</th>
              <th className="pb-2 text-right font-medium">Price</th>
              <th className="pb-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((it: { id: string; product_name: string; qty: number; unit_price: number; line_total: number }) => (
              <tr key={it.id}>
                <td className="py-2 text-slate-800">{it.product_name}</td>
                <td className="py-2 text-right text-slate-600">{Number(it.qty)}</td>
                <td className="py-2 text-right text-slate-600">
                  {formatMoney(Number(it.unit_price))}
                </td>
                <td className="py-2 text-right font-medium text-slate-900">
                  {formatMoney(Number(it.line_total))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 ml-auto max-w-xs space-y-1 border-t border-slate-200 pt-3 text-sm">
          <TotalRow label="Subtotal" value={formatMoney(Number(invoice.subtotal))} />
          {Number(invoice.discount) > 0 ? (
            <TotalRow
              label="Discount"
              value={`− ${formatMoney(Number(invoice.discount))}`}
            />
          ) : null}
          <TotalRow
            label={`Tax (${Number(invoice.tax_percent)}%)`}
            value={formatMoney(Number(invoice.tax_amount))}
          />
          <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatMoney(Number(invoice.total))}</span>
          </div>
        </div>

        <p className="mt-6 border-t border-slate-100 pt-3 text-center text-xs text-slate-400">
          Thank you for your business!
        </p>
      </article>
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-slate-600">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
