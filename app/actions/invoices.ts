"use server";

import { revalidatePath } from "next/cache";

import { TAX_PERCENT } from "@/lib/constants";
import type { ActionState } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export type CartLine = {
  product_id: string;
  product_name: string;
  qty: number;
  unit_price: number;
};

function toNum(v: FormDataEntryValue | null): number {
  const n = Number(String(v ?? ""));
  return Number.isFinite(n) ? n : 0;
}

export async function createInvoice(
  _prev: ActionState | undefined,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Not signed in." };

  // Cart lines arrive as parallel arrays from the billing form.
  const productIds = formData.getAll("product_id").map(String);
  const names = formData.getAll("product_name").map(String);
  const qtys = formData.getAll("qty").map(toNum);
  const prices = formData.getAll("unit_price").map(toNum);

  const lines: CartLine[] = [];
  for (let i = 0; i < productIds.length; i++) {
    if (!productIds[i]) continue;
    if (!(qtys[i] > 0)) continue;
    lines.push({
      product_id: productIds[i],
      product_name: names[i] ?? "",
      qty: qtys[i],
      unit_price: prices[i],
    });
  }

  if (lines.length === 0) {
    return { ok: false, message: "Add at least one product to the cart." };
  }

  const customerChoice = String(formData.get("customer_id") ?? "");
  const customerId = customerChoice && customerChoice !== "walkin" ? customerChoice : null;
  const discount = Math.max(0, toNum(formData.get("discount")));
  const taxPercent =
    formData.get("tax_percent") === null
      ? TAX_PERCENT
      : Math.max(0, toNum(formData.get("tax_percent")));

  const subtotal = lines.reduce((s, l) => s + l.qty * l.unit_price, 0);
  if (discount > subtotal) {
    return { ok: false, message: "Discount can't exceed the subtotal." };
  }
  const taxable = subtotal - discount;
  const taxAmount = Math.round(taxable * (taxPercent / 100) * 100) / 100;
  const total = Math.round((taxable + taxAmount) * 100) / 100;

  // Next invoice number: max existing numeric suffix + 1
  const { data: lastInv } = await supabase
    .from("invoices")
    .select("number")
    .order("number", { ascending: false })
    .limit(1);
  const lastNum = lastInv?.[0]?.number ?? "INV-0000";
  const nextSeq = (parseInt(lastNum.replace("INV-", ""), 10) || 0) + 1;
  const number = `INV-${String(nextSeq).padStart(4, "0")}`;

  const { data: invoice, error: invErr } = await supabase
    .from("invoices")
    .insert({
      user_id: user.id,
      number,
      customer_id: customerId,
      status: "unpaid",
      subtotal,
      discount,
      tax_percent: taxPercent,
      tax_amount: taxAmount,
      total,
    })
    .select("id")
    .single();

  if (invErr || !invoice) {
    return { ok: false, message: invErr?.message ?? "Could not save the invoice." };
  }

  // Items + stock movements in one shot
  const { error: itemsErr } = await supabase.from("invoice_items").insert(
    lines.map((l) => ({
      user_id: user.id,
      invoice_id: invoice.id,
      product_id: l.product_id,
      product_name: l.product_name,
      qty: l.qty,
      unit_price: l.unit_price,
      line_total: Math.round(l.qty * l.unit_price * 100) / 100,
    }))
  );
  if (itemsErr) {
    return { ok: false, message: itemsErr.message };
  }

  for (const line of lines) {
    // Read the current stock row (RLS scopes this to the owner).
    const { data: prod } = await supabase
      .from("products")
      .select("stock_qty")
      .eq("id", line.product_id)
      .single();
    if (!prod) continue;

    const newQty = Math.max(0, Number(prod.stock_qty) - line.qty);
    const { error: updErr } = await supabase
      .from("products")
      .update({ stock_qty: newQty })
      .eq("id", line.product_id);
    if (updErr) continue;

    await supabase.from("stock_movements").insert({
      user_id: user.id,
      product_id: line.product_id,
      change_qty: -line.qty,
      reason: "sale",
      ref_invoice_id: invoice.id,
    });
  }

  revalidatePath("/invoices");
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  revalidatePath("/reports");

  return { ok: true, message: `Invoice ${number} created.` };
}

export async function markInvoicePaid(id: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("invoices").update({ status: "paid" }).eq("id", id);

  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}
