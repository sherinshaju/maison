// CSV building for analytics exports (spec §14.2). Pure.

export type CsvValue = string | number | null | undefined;

/**
 * Escapes one CSV cell (RFC 4180): quotes cells containing commas, quotes or line breaks and doubles
 * inner quotes. Text starting with = + - @ or a tab/CR is prefixed with ' so spreadsheet apps don't
 * run it as a formula (CSV injection).
 */
export function escapeCsv(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let text = value;
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Header row + data rows, CRLF line endings, UTF-8 BOM so Excel shows Arabic correctly. */
export function toCsv(headers: string[], rows: CsvValue[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsv).join(','));
  return `﻿${lines.join('\r\n')}\r\n`;
}

/** Safe file name part: letters, numbers and hyphens only. */
export function fileSafe(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'all';
}
