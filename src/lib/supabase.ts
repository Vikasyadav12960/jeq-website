/**
 * Supabase client for the site's accounts.
 *
 * Built once at module load, and only when both `VITE_SUPABASE_URL` and
 * `VITE_SUPABASE_ANON_KEY` are present and the URL parses. Without credentials
 * the store falls back to its local preview adapter, so `pnpm dev` still runs
 * on a fresh checkout.
 */
import { createClient } from '@supabase/supabase-js';

const url = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function isHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const remoteAuthEnabled = isHttpUrl(url) && anonKey.length > 0;

export const supabase = remoteAuthEnabled
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;
