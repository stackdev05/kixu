import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from './types';

export type { Database, Json } from './types';
export type KixuSupabaseClient = SupabaseClient<Database>;

/**
 * Service-role client for the NestJS API and other trusted server contexts.
 * Bypasses RLS — never expose the service role key to the browser.
 */
export function createServiceClient(
  url: string,
  serviceRoleKey: string,
): KixuSupabaseClient {
  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Anon-key client for the React admin in the browser.
 * Uses the standard Supabase Auth flow (session persisted in storage).
 * Note: the Next.js portal uses `@supabase/ssr` instead for cookie-based SSR.
 */
export function createBrowserClient(
  url: string,
  anonKey: string,
): KixuSupabaseClient {
  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}
