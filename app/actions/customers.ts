"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/errors";

function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = String(v ?? "").trim();
  return s === "" ? null : s;
}

export async function saveCustomer(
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
  if (!name) return { ok: false, message: "Customer name is required." };

  const values = {
    name,
    phone: str(formData, "phone"),
    email: str(formData, "email"),
    notes: str(formData, "notes"),
  };

  if (id) {
    const { error } = await supabase.from("customers").update(values).eq("id", id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase
      .from("customers")
      .insert({ ...values, user_id: user.id });
    if (error) return { ok: false, message: error.message };
  }

  revalidatePath("/customers");
  return { ok: true, message: id ? "Customer updated." : "Customer added." };
}

export async function deleteCustomer(id: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("customers").delete().eq("id", id);
  revalidatePath("/customers");
}
