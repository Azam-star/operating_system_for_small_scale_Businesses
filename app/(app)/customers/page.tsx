import Link from "next/link";

import { EmptyState } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";

import CustomerForm from "./customer-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customers" };

export default async function CustomersPage() {
  const supabase = await createClient();
  const { data: customers } = await supabase
    .from("customers")
    .select("*")
    .order("name", { ascending: true });

  const rows = customers ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Customers</h1>
          <p className="text-sm text-slate-500">
            {rows.length} customer{rows.length === 1 ? "" : "s"}
          </p>
        </div>
        <CustomerForm triggerLabel="+ Add customer" />
      </header>

      {rows.length === 0 ? (
        <div className="dos-card">
          <EmptyState
            title="No customers yet"
            hint="Add customers to track their purchase history and outstanding dues."
          />
        </div>
      ) : (
        <div className="dos-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Notes</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/customers/${c.id}`}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.phone ?? "—"}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-500">
                    {c.notes ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <CustomerForm
                      customer={c}
                      triggerLabel="Edit"
                      triggerClass="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    />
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
