const raw = process.env;

const rawUrl = raw.NEXT_PUBLIC_SUPABASE_URL;
const rawKey = raw.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured =
  Boolean(rawUrl) &&
  Boolean(rawKey) &&
  !rawUrl!.startsWith("your-supabase") &&
  !rawKey!.startsWith("your-supabase");

export type SupabaseEnv = {
  url: string;
  anonKey: string;
};

export function getSupabaseEnv(): SupabaseEnv {
  if (!isSupabaseConfigured) {
    // Placeholder values keep client construction harmless before setup:
    // queries resolve to empty/error results (never thrown), the layout
    // redirects to /login, and the UI shows the setup checklist.
    return {
      url: "http://localhost:54321",
      anonKey: "placeholder-anon-key",
    };
  }
  return { url: rawUrl!, anonKey: rawKey! };
}
