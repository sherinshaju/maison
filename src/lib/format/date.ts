// Dates and times in the business time zone (architecture plan D9).
export const BUSINESS_TZ = 'Asia/Dubai';

export function formatDate(value: string | Date, locale: 'en' | 'ar' = 'en'): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', {
    timeZone: BUSINESS_TZ, day: 'numeric', month: 'short', year: 'numeric',
  }).format(new Date(value));
}

export function formatDateTime(value: string | Date, locale: 'en' | 'ar' = 'en'): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', {
    timeZone: BUSINESS_TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(value));
}

/** "2026-12-13T09:30" in Dubai time, for <input type="datetime-local">. */
export function toDubaiInput(value: string | null | undefined): string {
  if (!value) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

/** Dubai-local "YYYY-MM-DDTHH:mm" → ISO UTC string. Dubai is UTC+4 with no DST. */
export function fromDubaiInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(`${value}:00+04:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function relativeFromNow(value: string | Date): string {
  const diff = (new Date(value).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
}
