import { createClient } from '@supabase/supabase-js';
import { getSupabaseEnv } from './env';

// Cookie-less client for public reads inside 'use cache' scopes (no session, anon role).
// Guests can only call public_branch_menu & friends (architecture plan D11).
export function createPublicClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
