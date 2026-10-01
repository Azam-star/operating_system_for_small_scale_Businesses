"use client";

import { createBrowserClient } from "@supabase/ssr";

import { getSupabaseEnv } from "../env";

/** Browser client for client components (login form). */
export function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient(url, anonKey);
}
