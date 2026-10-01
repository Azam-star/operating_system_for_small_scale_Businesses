"use client";

import { useActionState, useState } from "react";

import { saveProduct } from "@/app/actions/products";
import Modal from "@/components/modal";
import type { ActionState } from "@/lib/errors";
import type { Product } from "@/lib/types";

const initialState: ActionState = { ok: true };

export default function ProductForm({
  product,
  triggerLabel,
  triggerClass,
}: {
  product?: Product;
  triggerLabel: string;
  triggerClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (previousState: ActionState, formData: FormData) => {
      const result = await saveProduct(previousState, formData);
      if (result.ok) setOpen(false);
      return result;
    },
    initialState
  );

  return (
    <>
      <button
        type="button"
        className={triggerClass ?? "dos-btn dos-btn-primary"}
        onClick={() => setOpen(true)}
      >
        {triggerLabel}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={product ? "Edit product" : "Add product"}>
        <form action={formAction} className="space-y-3">
          {product ? <input type="hidden" name="id" value={product.id} /> : null}

          <div>
            <label className="dos-label" htmlFor="p-name">Name *</label>
            <input id="p-name" name="name" required defaultValue={product?.name} className="dos-input" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="dos-label" htmlFor="p-sku">SKU</label>
              <input id="p-sku" name="sku" defaultValue={product?.sku ?? ""} className="dos-input" />
            </div>
            <div>
              <label className="dos-label" htmlFor="p-cat">Category</label>
              <input id="p-cat" name="category" defaultValue={product?.category ?? ""} className="dos-input" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="dos-label" htmlFor="p-unit">Unit</label>
              <input id="p-unit" name="unit" defaultValue={product?.unit ?? "pcs"} className="dos-input" />
            </div>
            <div>
              <label className="dos-label" htmlFor="p-cost">Cost price</label>
              <input id="p-cost" name="cost_price" type="number" step="0.01" min="0" defaultValue={product?.cost_price ?? ""} className="dos-input" />
            </div>
            <div>
              <label className="dos-label" htmlFor="p-sell">Sell price</label>
              <input id="p-sell" name="sell_price" type="number" step="0.01" min="0" defaultValue={product?.sell_price ?? ""} className="dos-input" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="dos-label" htmlFor="p-stock">Stock qty</label>
              <input id="p-stock" name="stock_qty" type="number" step="1" min="0" defaultValue={product?.stock_qty ?? 0} className="dos-input" />
            </div>
            <div>
              <label className="dos-label" htmlFor="p-thr">Low stock alert at</label>
              <input id="p-thr" name="low_stock_threshold" type="number" step="1" min="0" defaultValue={product?.low_stock_threshold ?? 5} className="dos-input" />
            </div>
          </div>

          {state && !state.ok && state.message ? (
            <p className="dos-error">{state.message}</p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="dos-btn dos-btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className="dos-btn dos-btn-primary">
              {pending ? "Saving…" : "Save product"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
