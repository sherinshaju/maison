import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseEnv } from './env';

// Supabase client for Client Components (admin UI). Publishable key only.
export function createClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createBrowserClient(url, publishableKey);
}
