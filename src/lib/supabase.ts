import type { SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Accounts are optional: without these public env vars the site runs in guest-only mode. */
export const accountsEnabled = Boolean(url && anonKey);

let client: SupabaseClient | null = null;
let loading: Promise<SupabaseClient | null> | null = null;

/** Loads the Supabase SDK on demand, so guest-only deployments never download it. */
export function loadSupabase(): Promise<SupabaseClient | null> {
  if (!accountsEnabled) return Promise.resolve(null);
  loading ??= import('@supabase/supabase-js').then(({ createClient }) => (client = createClient(url as string, anonKey as string)));
  return loading;
}

/** The client once loadSupabase() has resolved; null before that or when accounts are disabled. */
export const getSupabase = () => client;
