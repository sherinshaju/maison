// AED money helpers (maison-menu-engine §2, §10). Prices arrive from Postgres as numeric
// (number or string); all arithmetic happens in integer fils, never in floats.

export type Fils = number & { readonly __brand: 'fils' };

/** Parses "22", "22.5", "22.50", 22.5 → 2250 fils. Throws on anything else. */
export function toFils(value: number | string): Fils {
  const text = typeof value === 'number' ? value.toFixed(2) : value.trim();
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) throw new Error(`Invalid AED amount: ${String(value)}`);
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? '0').padEnd(2, '0'));
  return (whole * 100 + fraction) as Fils;
}

/** 2250 fils → "22.50" (the string Postgres numeric(10,2) expects). */
export function filsToDecimal(fils: number): string {
  const sign = fils < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(fils));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

type FormatOptions = { locale?: 'en' | 'ar'; decimals?: 'always' | 'auto' };

/**
 * Formats an AED amount: "AED 22" / "AED 22.50" in English, "22 د.إ" in Arabic.
 * decimals 'auto' hides ".00" (settings.show_price_decimals = false).
 */
export function formatAED(value: number | string, { locale = 'en', decimals = 'auto' }: FormatOptions = {}): string {
  const fils = toFils(value);
  const hasFraction = fils % 100 !== 0;
  const digits = decimals === 'always' || hasFraction ? 2 : 0;
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-AE', {
    style: 'currency',
    currency: 'AED',
    currencyDisplay: locale === 'ar' ? 'symbol' : 'code',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
    .format(fils / 100)
    .replace(/ /g, ' ');
}
