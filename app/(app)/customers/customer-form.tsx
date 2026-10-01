"use client";

import { useActionState, useState } from "react";

import { saveCustomer } from "@/app/actions/customers";
import Modal from "@/components/modal";
import type { ActionState } from "@/lib/errors";
import type { Customer } from "@/lib/types";

const initialState: ActionState = { ok: true };

export default function CustomerForm({
  customer,
  triggerLabel,
  triggerClass,
}: {
  customer?: Customer;
  triggerLabel: string;
  triggerClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (previousState: ActionState, formData: FormData) => {
      const result = await saveCustomer(previousState, formData);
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

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={customer ? "Edit customer" : "Add customer"}
      >
        <form action={formAction} className="space-y-3">
          {customer ? <input type="hidden" name="id" value={customer.id} /> : null}

          <div>
            <label className="dos-label" htmlFor="c-name">Name *</label>
            <input id="c-name" name="name" required defaultValue={customer?.name} className="dos-input" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="dos-label" htmlFor="c-phone">Phone</label>
              <input id="c-phone" name="phone" defaultValue={customer?.phone ?? ""} className="dos-input" />
            </div>
            <div>
              <label className="dos-label" htmlFor="c-email">Email</label>
              <input id="c-email" name="email" type="email" defaultValue={customer?.email ?? ""} className="dos-input" />
            </div>
          </div>

          <div>
            <label className="dos-label" htmlFor="c-notes">Notes</label>
            <textarea
              id="c-notes"
              name="notes"
              rows={2}
              defaultValue={customer?.notes ?? ""}
              className="dos-input"
              placeholder="e.g. prefers credit, buys monthly…"
            />
          </div>

          {state && !state.ok && state.message ? (
            <p className="dos-error">{state.message}</p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="dos-btn dos-btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className="dos-btn dos-btn-primary">
              {pending ? "Saving…" : "Save customer"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
