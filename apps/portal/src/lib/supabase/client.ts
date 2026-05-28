import { createBrowserClient } from "@supabase/ssr";

import type { Database, KixuSupabaseClient } from "@kixu/db";

const PLACEHOLDER_URL = "https://placeholder.supabase.invalid";
const PLACEHOLDER_KEY = "placeholder-anon-key";

export function createClient(): KixuSupabaseClient {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL || PLACEHOLDER_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || PLACEHOLDER_KEY,
  );
}
