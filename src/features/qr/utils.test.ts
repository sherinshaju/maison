import { describe, expect, it } from 'vitest';
import { menuBaseUrl, originFromHeaders, parseQrFormat, pdfSafeText, publicMenuUrl, qrFileName, qrTargetUrl, shortMenuUrl } from './utils';

describe('menu URLs', () => {
  it('prefers the configured base and trims trailing slashes', () => {
    expect(menuBaseUrl('https://menu.msm.ae/', 'http://localhost:3000')).toBe('https://menu.msm.ae');
    expect(menuBaseUrl('', 'http://localhost:3000')).toBe('http://localhost:3000');
    expect(menuBaseUrl(undefined, 'https://x.vercel.app/')).toBe('https://x.vercel.app');
  });

  it('builds the permanent URL and the QR target', () => {
    expect(publicMenuUrl('https://menu.msm.ae', 'galleria')).toBe('https://menu.msm.ae/galleria');
    expect(qrTargetUrl('https://menu.msm.ae/', 'bas-mall')).toBe('https://menu.msm.ae/bas-mall?src=qr');
    expect(shortMenuUrl('https://menu.msm.ae', 'bas-mall')).toBe('menu.msm.ae/bas-mall');
  });
});

describe('formats and file names', () => {
  it('parses only known formats', () => {
    expect(parseQrFormat('png')).toBe('png');
    expect(parseQrFormat('pdf')).toBe('pdf');
    expect(parseQrFormat('PNG')).toBeNull();
    expect(parseQrFormat(null)).toBeNull();
    expect(parseQrFormat('exe')).toBeNull();
  });

  it('names files msm-qr-<slug>.<ext> with a safe slug', () => {
    expect(qrFileName('galleria', 'svg')).toBe('msm-qr-galleria.svg');
    expect(qrFileName('a"b/../c', 'pdf')).toBe('msm-qr-abc.pdf');
  });
});

describe('originFromHeaders', () => {
  const from = (h: Record<string, string>) => originFromHeaders((n) => h[n] ?? null);
  it('uses forwarded headers when present', () => {
    expect(from({ 'x-forwarded-host': 'menu.msm.ae', 'x-forwarded-proto': 'https', host: 'internal' })).toBe('https://menu.msm.ae');
  });
  it('defaults to http for localhost and https elsewhere', () => {
    expect(from({ host: 'localhost:3000' })).toBe('http://localhost:3000');
    expect(from({ host: 'preview.example.com' })).toBe('https://preview.example.com');
  });
});

describe('pdfSafeText', () => {
  it('keeps Latin text, swaps typographic marks and drops what standard fonts cannot draw', () => {
    expect(pdfSafeText('Café – Galleria’s')).toBe("Café - Galleria's");
    expect(pdfSafeText('Galleria غاليريا')).toBe('Galleria');
  });
});
