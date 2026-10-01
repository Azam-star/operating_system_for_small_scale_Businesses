"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/errors";

function num(fd: FormData, key: string): number {
  const v = fd.get(key);
  if (v === null || String(v).trim() === "") return 0;
  const n = Number(String(v));
  return Number.isFinite(n) ? n : 0;
}

function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = String(v ?? "").trim();
  return s === "" ? null : s;
}

export async function saveProduct(
  _prev: ActionState | undefined,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Not signed in." };

  const id = str(formData, "id");
  const name = str(formData, "name");
  if (!name) return { ok: false, message: "Product name is required." };

  const values = {
    name,
    sku: str(formData, "sku"),
    category: str(formData, "category"),
    unit: str(formData, "unit") ?? "pcs",
    cost_price: num(formData, "cost_price"),
    sell_price: num(formData, "sell_price"),
    stock_qty: num(formData, "stock_qty"),
    low_stock_threshold: num(formData, "low_stock_threshold"),
  };

  if (id) {
    const { error } = await supabase
      .from("products")
      .update(values)
      .eq("id", id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase
      .from("products")
      .insert({ ...values, user_id: user.id });
    if (error) return { ok: false, message: error.message };
  }

  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  return { ok: true, message: id ? "Product updated." : "Product added." };
}

export async function deleteProduct(id: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("products").delete().eq("id", id);
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
}

export async function adjustStock(
  _prev: ActionState | undefined,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Not signed in." };

  const productId = str(formData, "product_id");
  const change = num(formData, "change_qty");
  const reason = str(formData, "reason") ?? "adjustment";

  if (!productId) return { ok: false, message: "Pick a product." };
  if (change === 0) return { ok: false, message: "Quantity can't be zero." };

  // Read current stock and owner together (also validates ownership via RLS).
  const { data: product, error: fetchErr } = await supabase
    .from("products")
    .select("stock_qty, user_id")
    .eq("id", productId)
    .single();

  if (fetchErr || !product) {
    return { ok: false, message: "Product not found." };
  }

  const newQty = Number(product.stock_qty) + change;
  if (newQty < 0) {
    return { ok: false, message: "That would make stock negative." };
  }

  const { error: updErr } = await supabase
    .from("products")
    .update({ stock_qty: newQty })
    .eq("id", productId);
  if (updErr) return { ok: false, message: updErr.message };

  const { error: mvErr } = await supabase.from("stock_movements").insert({
    user_id: user.id,
    product_id: productId,
    change_qty: change,
    reason,
  });
  if (mvErr) return { ok: false, message: mvErr.message };

  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  return { ok: true, message: `Stock updated (${change > 0 ? "+" : ""}${change}).` };
}
