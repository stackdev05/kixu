import { createBrowserClient, type KixuSupabaseClient } from "@kixu/db";

export const supabase: KixuSupabaseClient = createBrowserClient(
  import.meta.env.VITE_SUPABASE_URL ?? "",
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? "",
);
