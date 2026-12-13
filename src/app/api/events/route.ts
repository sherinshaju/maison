import { NextResponse, type NextRequest } from 'next/server';
import { createPublicClient } from '@/lib/supabase/public';
import { clientIp, rateLimit } from '@/lib/ratelimit';

// Anonymous menu events (analytics-tracking skill). Validated here and again in
// public.log_menu_events; no personal data is stored. Always answers 204.
const TYPES = new Set(['menu_open', 'category_view', 'product_view', 'offer_view', 'banner_view', 'banner_click',
  'review_click', 'language_switch']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID_FIELDS = ['branch_id', 'product_id', 'category_id', 'offer_id', 'banner_id'] as const;

function deviceType(ua: string): 'mobile' | 'tablet' | 'desktop' {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|android/i.test(ua)) return 'mobile';
  return 'desktop';
}

function clean(raw: unknown, device: string) {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Record<string, unknown>;
  if (typeof e.event_type !== 'string' || !TYPES.has(e.event_type)) return null;
  const out: Record<string, string> = { event_type: e.event_type, device_type: device };
  for (const f of ID_FIELDS) {
    const v = e[f];
    if (typeof v === 'string' && UUID.test(v)) out[f] = v;
  }
  if (!out.branch_id) return null;
  if (e.source === 'qr' || e.source === 'link') out.source = e.source;
  if (e.locale === 'en' || e.locale === 'ar') out.locale = e.locale;
  return out;
}

export async function POST(request: NextRequest) {
  const none = new NextResponse(null, { status: 204 });
  const limit = await rateLimit(`events:${clientIp(request.headers)}`, 60, 60);
  if (!limit.ok) return none;

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 20_000) return none;
    body = JSON.parse(text);
  } catch {
    return none;
  }
  const list = Array.isArray((body as { events?: unknown })?.events) ? (body as { events: unknown[] }).events : [];
  const device = deviceType(request.headers.get('user-agent') ?? '');
  const events = list.slice(0, 50).map((e) => clean(e, device)).filter(Boolean);
  if (!events.length || process.env.MENU_FIXTURES === '1') return none;

  try {
    await createPublicClient().rpc('log_menu_events', { p_events: events });
  } catch {
    /* never fail the guest's page */
  }
  return none;
}
