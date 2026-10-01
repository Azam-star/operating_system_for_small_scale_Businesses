"use client";

import { useTransition } from "react";

import { markInvoicePaid } from "@/app/actions/invoices";

export default function MarkPaidButton({
  invoiceId,
  className,
}: {
  invoiceId: string;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      className={
        className ??
        "rounded-md px-2 py-1 text-xs font-medium text-emerald-600 hover:bg-emerald-50"
      }
      onClick={() => startTransition(() => markInvoicePaid(invoiceId))}
    >
      {pending ? "…" : "Mark paid"}
    </button>
  );
}
