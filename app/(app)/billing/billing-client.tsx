"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";

import { createInvoice } from "@/app/actions/invoices";
import type { ActionState } from "@/lib/errors";
import { formatMoney } from "@/lib/format";
import type { Customer, Product } from "@/lib/types";
import { TAX_PERCENT } from "@/lib/constants";

type Line = {
  key: string;
  product_id: string;
  product_name: string;
  unit: string;
  qty: number;
  unit_price: number;
};

const initialState: ActionState = { ok: true };

export default function BillingClient({
  products,
  customers,
}: {
  products: Product[];
  customers: Pick<Customer, "id" | "name">[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState(0);
  const [taxPercent, setTaxPercent] = useState(TAX_PERCENT);
  const [state, formAction, pending] = useActionState(createInvoice, initialState);
  const [savedNumber, setSavedNumber] = useState<string | null>(null);

  useEffect(() => {
    if (state.ok && state.message?.startsWith("Invoice")) {
      setSavedNumber(state.message);
      setLines([]);
      setDiscount(0);
      router.refresh();
    }
  }, [state, router]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku ?? "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [products, search]);

  const subtotal = lines.reduce((s, l) => s + l.qty * l.unit_price, 0);
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = Math.round(taxable * (taxPercent / 100) * 100) / 100;
  const total = taxable + taxAmount;

  function addProduct(p: Product) {
    setLines((prev) => {
      const found = prev.find((l) => l.product_id === p.id);
      if (found) {
        return prev.map((l) =>
          l.product_id === p.id ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [
        ...prev,
        {
          key: `${p.id}-${Date.now()}`,
          product_id: p.id,
          product_name: p.name,
          unit: p.unit,
          qty: 1,
          unit_price: Number(p.sell_price),
        },
      ];
    });
  }

  function setQty(key: string, qty: number) {
    setLines((prev) =>
      prev
        .map((l) => (l.key === key ? { ...l, qty } : l))
        .filter((l) => l.qty > 0)
    );
  }

  function setPrice(key: string, price: number) {
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, unit_price: price } : l))
    );
  }

  if (savedNumber) {
    return (
      <div className="dos-card mx-auto max-w-md p-8 text-center">
        <p className="text-4xl">🧾</p>
        <h2 className="mt-3 text-lg font-semibold text-slate-900">
          {savedNumber}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Invoice saved. Stock has been updated.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            className="dos-btn dos-btn-primary"
            onClick={() => setSavedNumber(null)}
          >
            New sale
          </button>
          <button
            type="button"
            className="dos-btn dos-btn-secondary"
            onClick={() => router.push("/invoices")}
          >
            View invoices
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Product picker */}
      <section className="dos-card p-4 lg:col-span-2">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Products</h2>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or SKU…"
          className="dos-input mb-3"
        />
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {filtered.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => addProduct(p)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-left text-sm hover:border-blue-200 hover:bg-blue-50/50"
              >
                <span className="truncate pr-2">
                  <span className="block font-medium text-slate-800">{p.name}</span>
                  <span className="text-xs text-slate-400">
                    {formatMoney(Number(p.sell_price))} · {Number(p.stock_qty)} {p.unit} in stock
                  </span>
                </span>
                <span className="shrink-0 text-blue-600">＋</span>
              </button>
            </li>
          ))}
          {filtered.length === 0 ? (
            <li className="py-6 text-center text-sm text-slate-400">No matches</li>
          ) : null}
        </ul>
      </section>

      {/* Cart + checkout */}
      <section className="lg:col-span-3">
        <form action={formAction} className="dos-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Cart</h2>

          {lines.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Pick products from the left to build the bill.
            </p>
          ) : (
            <div className="space-y-2">
              {lines.map((l) => (
                <div
                  key={l.key}
                  className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 rounded-lg border border-slate-100 px-3 py-2"
                >
                  <input type="hidden" name="product_id" value={l.product_id} />
                  <input type="hidden" name="product_name" value={l.product_name} />
                  <div>
                    <p className="text-sm font-medium text-slate-800">{l.product_name}</p>
                    <p className="text-xs text-slate-400">{l.unit}</p>
                  </div>
                  <input
                    name="qty"
                    type="number"
                    min={1}
                    step={1}
                    value={l.qty}
                    onChange={(e) => setQty(l.key, Number(e.target.value))}
                    className="dos-input w-16 px-2 py-1 text-center"
                    aria-label={`Quantity for ${l.product_name}`}
                  />
                  <input
                    name="unit_price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={l.unit_price}
                    onChange={(e) => setPrice(l.key, Number(e.target.value))}
                    className="dos-input w-24 px-2 py-1 text-right"
                    aria-label={`Unit price for ${l.product_name}`}
                  />
                  <span className="w-20 text-right text-sm font-medium text-slate-900">
                    {formatMoney(l.qty * l.unit_price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty(l.key, 0)}
                    className="col-span-4 text-right text-xs font-medium text-rose-500 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="dos-label" htmlFor="customer_id">Customer</label>
              <select id="customer_id" name="customer_id" className="dos-input" defaultValue="walkin">
                <option value="walkin">Walk-in customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="dos-label" htmlFor="discount">Discount (₹)</label>
                <input
                  id="discount"
                  name="discount"
                  type="number"
                  min={0}
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                  className="dos-input"
                />
              </div>
              <div>
                <label className="dos-label" htmlFor="tax_percent">Tax %</label>
                <input
                  id="tax_percent"
                  name="tax_percent"
                  type="number"
                  min={0}
                  step="0.5"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(Number(e.target.value) || 0)}
                  className="dos-input"
                />
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 text-sm">
            <Row label="Subtotal" value={formatMoney(subtotal)} />
            <Row label="Discount" value={`− ${formatMoney(Math.min(discount, subtotal))}`} />
            <Row label={`Tax (${taxPercent}%)`} value={formatMoney(taxAmount)} />
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>Total</span>
              <span>{formatMoney(total)}</span>
            </div>
          </div>

          {state && !state.ok && state.message ? (
            <p className="dos-error mt-3">{state.message}</p>
          ) : null}

          <button
            type="submit"
            disabled={pending || lines.length === 0}
            className="dos-btn dos-btn-primary mt-4 w-full"
          >
            {pending ? "Saving…" : `Save invoice · ${formatMoney(total)}`}
          </button>
          <p className="mt-2 text-center text-xs text-slate-400">
            Saving deducts stock and records each movement.
          </p>
        </form>
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-slate-600">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
