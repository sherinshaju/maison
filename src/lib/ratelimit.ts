import 'server-only';

// Fixed-window limiter. Uses Upstash Redis REST when configured (shared across serverless
// instances, maison-app-security §3); otherwise falls back to per-instance memory.
type Result = { ok: boolean; remaining: number };

const memory = new Map<string, { count: number; reset: number }>();

async function upstash(key: string, windowSec: number): Promise<number | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const res = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['INCR', key], ['EXPIRE', key, String(windowSec), 'NX']]),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: number }[];
    const count = Number(data[0]?.result);
    return Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}

export async function rateLimit(id: string, limit: number, windowSec: number): Promise<Result> {
  const bucket = Math.floor(Date.now() / 1000 / windowSec);
  const key = `rl:${id}:${bucket}`;
  const shared = await upstash(key, windowSec);
  if (shared !== null) return { ok: shared <= limit, remaining: Math.max(0, limit - shared) };

  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.reset < now) {
    memory.set(key, { count: 1, reset: now + windowSec * 1000 });
    if (memory.size > 5000) for (const [k, v] of memory) if (v.reset < now) memory.delete(k);
    return { ok: true, remaining: limit - 1 };
  }
  entry.count += 1;
  return { ok: entry.count <= limit, remaining: Math.max(0, limit - entry.count) };
}

export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown';
}
