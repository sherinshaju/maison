import { NextResponse } from 'next/server';
import { getSupabaseEnv } from '@/lib/supabase/env';

// Uptime check (architecture plan §5). Reports only whether Supabase answers;
// no keys, versions or other details leave the server.
export async function GET() {
  try {
    const { url, publishableKey } = getSupabaseEnv();
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: publishableKey },
      cache: 'no-store',
    });
    const ok = res.ok;
    return NextResponse.json({ status: ok ? 'ok' : 'degraded', supabase: ok }, { status: ok ? 200 : 503 });
  } catch {
    return NextResponse.json({ status: 'down', supabase: false }, { status: 503 });
  }
}
