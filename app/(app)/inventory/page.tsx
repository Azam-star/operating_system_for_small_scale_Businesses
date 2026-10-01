import { Badge, EmptyState } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

import ProductForm from "./product-form";
import StockAdjustForm from "./stock-adjust-form";
import SearchBox from "./search-box";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventory" };

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  const supabase = await createClient();
  let dbQuery = supabase
    .from("products")
    .select("*")
    .order("name", { ascending: true });

  if (query) {
    dbQuery = dbQuery.ilike("name", `%${query}%`);
  }

  const { data: products } = await dbQuery;
  const rows = products ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Inventory</h1>
          <p className="text-sm text-slate-500">
            {rows.length} product{rows.length === 1 ? "" : "s"}
            {rows.some((p) => Number(p.stock_qty) <= Number(p.low_stock_threshold))
              ? " · some items are running low"
              : ""}
          </p>
        </div>
        <ProductForm triggerLabel="+ Add product" />
      </header>

      <SearchBox initialQuery={query} />

      {rows.length === 0 ? (
        <div className="dos-card">
          <EmptyState
            title={query ? `No products match “${query}”` : "No products yet"}
            hint={
              query
                ? "Try a different search term."
                : "Add your first product, or run the seed SQL to load demo data."
            }
          />
        </div>
      ) : (
        <div className="dos-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 text-right font-medium">Cost</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
                <th className="px-4 py-3 text-right font-medium">Stock</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((p) => {
                const low = Number(p.stock_qty) <= Number(p.low_stock_threshold);
                return (
                  <tr key={p.id} className={low ? "bg-rose-50/50" : "hover:bg-slate-50"}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.sku ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.category ?? "—"}</td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      {formatMoney(Number(p.cost_price))}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {formatMoney(Number(p.sell_price))}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {low ? (
                        <Badge tone="rose">
                          {Number(p.stock_qty)} {p.unit} · low
                        </Badge>
                      ) : (
                        <span className="text-slate-700">
                          {Number(p.stock_qty)} {p.unit}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <StockAdjustForm
                          product={{ id: p.id, name: p.name, unit: p.unit }}
                        />
                        <ProductForm
                          product={p}
                          triggerLabel="Edit"
                          triggerClass="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
