import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from './types';

export type { Database } from './types';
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
 * Anon-key client for the Next.js portal and React admin in the browser.
 * Uses the standard Supabase Auth flow (session persisted in storage).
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

/**
 * Anon-key client for Next.js server components and route handlers.
 * Optionally forwards a user access token so RLS sees auth.uid().
 */
export function createServerClient(
  url: string,
  anonKey: string,
  accessToken?: string,
): KixuSupabaseClient {
  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
  });
}
