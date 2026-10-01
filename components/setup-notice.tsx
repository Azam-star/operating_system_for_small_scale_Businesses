import Link from "next/link";

import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export default async function SetupNotice() {
  if (!isSupabaseConfigured) {
    return (
      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Supabase isn&apos;t connected yet. Follow the setup steps on the{" "}
        <Link href="/login" className="font-medium underline">
          login page
        </Link>{" "}
        to enable this POC.
      </div>
    );
  }

  try {
    const supabase = await createClient();
    const { count } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true });

    if (!count) {
      return (
        <div className="mb-6 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-800">
          No products yet. Run the SEED DATA block from{" "}
          <code className="rounded bg-white/60 px-1">supabase/schema.sql</code> in the
          Supabase SQL Editor to load demo inventory, customers and 60 days of
          invoices — or start adding your own in{" "}
          <Link href="/inventory" className="font-medium underline">
            Inventory
          </Link>
          .
        </div>
      );
    }
  } catch {
    // Table might not exist yet (schema step not run) — the pages will show
    // their own empty states.
  }

  return null;
}
