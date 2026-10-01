"use client";

import { useActionState, useState } from "react";

import { adjustStock } from "@/app/actions/products";
import Modal from "@/components/modal";
import type { ActionState } from "@/lib/errors";
import type { Product } from "@/lib/types";

const initialState: ActionState = { ok: true };

export default function StockAdjustForm({
  product,
}: {
  product: Pick<Product, "id" | "name" | "unit">;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (previousState: ActionState, formData: FormData) => {
      const result = await adjustStock(previousState, formData);
      if (result.ok) setOpen(false);
      return result;
    },
    initialState
  );

  return (
    <>
      <button
        type="button"
        className="rounded-md px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
        onClick={() => setOpen(true)}
      >
        Adjust
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={`Adjust stock — ${product.name}`}>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="product_id" value={product.id} />

          <div>
            <label className="dos-label" htmlFor="change_qty">
              Change in quantity (use negative for stock out)
            </label>
            <input
              id="change_qty"
              name="change_qty"
              type="number"
              step="1"
              required
              placeholder="e.g. 10 or -2"
              className="dos-input"
            />
          </div>

          <div>
            <label className="dos-label" htmlFor="reason">Reason</label>
            <select id="reason" name="reason" className="dos-input" defaultValue="restock">
              <option value="restock">Restock (purchase)</option>
              <option value="damage">Damage / loss</option>
              <option value="return">Customer return</option>
              <option value="correction">Stock count correction</option>
            </select>
          </div>

          {state && !state.ok && state.message ? (
            <p className="dos-error">{state.message}</p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="dos-btn dos-btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className="dos-btn dos-btn-primary">
              {pending ? "Saving…" : "Apply"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
