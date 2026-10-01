import { EmptyState } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";

import BillingClient from "./billing-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Billing" };

export default async function BillingPage() {
  const supabase = await createClient();

  const [{ data: products }, { data: customers }] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .order("name", { ascending: true }),
    supabase
      .from("customers")
      .select("id, name")
      .order("name", { ascending: true }),
  ]);

  const prods = products ?? [];
  const custs = customers ?? [];

  if (prods.length === 0) {
    return (
      <div className="space-y-5">
        <header>
          <h1 className="text-xl font-bold text-slate-900">Billing</h1>
        </header>
        <div className="dos-card">
          <EmptyState
            title="No products to bill"
            hint="Add products in Inventory first, then come back to create invoices."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-slate-900">Billing</h1>
        <p className="text-sm text-slate-500">
          Build a bill, save it as an invoice. Stock is deducted automatically.
        </p>
      </header>
      <BillingClient products={prods} customers={custs} />
    </div>
  );
}
