import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/** Reads the `role` claim from a Supabase JWT payload, or null if it is not one. */
function jwtRole(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload: unknown = JSON.parse(atob(padded));
    if (!payload || typeof payload !== 'object') return null;
    const role = (payload as { role?: unknown }).role;
    return typeof role === 'string' ? role : null;
  } catch {
    return null;
  }
}

/**
 * Every `VITE_*` value is inlined into the public bundle. Refuse to build if
 * the Supabase key looks like a secret key: a service_role key in the bundle
 * would bypass row level security for anyone who views the page source.
 */
function assertPublicSupabaseKey(key: string): void {
  if (!key) return;
  if (key.startsWith('sb_secret_') || jwtRole(key) === 'service_role') {
    throw new Error(
      'VITE_SUPABASE_ANON_KEY contains a secret/service_role key. Use the anon or publishable key; VITE_* values are shipped to every visitor.',
    );
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  assertPublicSupabaseKey(String(env.VITE_SUPABASE_ANON_KEY ?? '').trim());

  return {
    plugins: [react()],
    build: {
      target: 'es2022',
    },
  };
});
