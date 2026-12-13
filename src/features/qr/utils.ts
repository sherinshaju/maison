// Pure helpers for permanent branch URLs and QR files (maison-menu-engine §8, plan D16).

export const QR_FORMATS = ['png', 'svg', 'pdf'] as const;
export type QrFormat = (typeof QR_FORMATS)[number];

export const QR_DARK = '#0e3b2c';

export const QR_CONTENT_TYPES: Record<QrFormat, string> = {
  png: 'image/png',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
};

/** The menu domain: NEXT_PUBLIC_MENU_BASE_URL when set, else the current request origin. No trailing slash. */
export function menuBaseUrl(configured: string | null | undefined, origin: string): string {
  const base = configured?.trim() || origin;
  return base.replace(/\/+$/, '');
}

/** Public menu address guests and staff open, e.g. https://menu.msm.ae/galleria */
export function publicMenuUrl(base: string, slug: string): string {
  return `${base.replace(/\/+$/, '')}/${encodeURIComponent(slug)}`;
}

/** What the QR encodes: the permanent URL plus ?src=qr so scans are counted apart from shared links. */
export function qrTargetUrl(base: string, slug: string): string {
  return `${publicMenuUrl(base, slug)}?src=qr`;
}

/** "menu.msm.ae/galleria" for printing under the code. */
export function shortMenuUrl(base: string, slug: string): string {
  return publicMenuUrl(base, slug).replace(/^https?:\/\//, '');
}

export function parseQrFormat(value: string | null | undefined): QrFormat | null {
  return (QR_FORMATS as readonly string[]).includes(value ?? '') ? (value as QrFormat) : null;
}

export function qrFileName(slug: string, format: QrFormat): string {
  const safe = slug.replace(/[^a-z0-9-]/gi, '') || 'branch';
  return `msm-qr-${safe}.${format}`;
}

/** Origin from forwarded request headers (Vercel and local dev). */
export function originFromHeaders(get: (name: string) => string | null): string {
  const host = get('x-forwarded-host') ?? get('host') ?? 'localhost:3000';
  const proto = get('x-forwarded-proto')?.split(',')[0]?.trim() || (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? 'http' : 'https');
  return `${proto}://${host.split(',')[0].trim()}`;
}

/**
 * Standard PDF fonts only cover Latin-1 (WinAnsi). Swap common typographic characters for
 * ASCII and drop anything else (e.g. Arabic) so drawing text never throws.
 */
export function pdfSafeText(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
