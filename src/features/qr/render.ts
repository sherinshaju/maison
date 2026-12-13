import 'server-only';
import QRCode from 'qrcode';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { QR_DARK, pdfSafeText } from './utils';

// Server-side QR rendering (spec §12). Every format encodes the same permanent URL.
const base = { errorCorrectionLevel: 'Q', margin: 4, color: { dark: QR_DARK, light: '#ffffff' } } as const;

export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { ...base, type: 'svg' });
}

export function qrPng(url: string, width = 1200): Promise<Buffer> {
  return QRCode.toBuffer(url, { ...base, type: 'png', width });
}

const A6: [number, number] = [297.64, 419.53];
const brand = rgb(14 / 255, 59 / 255, 44 / 255);
const gold = rgb(184 / 255, 145 / 255, 79 / 255);
const muted = rgb(94 / 255, 106 / 255, 99 / 255);

/**
 * A6 portrait table card: brand name, branch, "Scan for our menu", the code and the short URL.
 * English only: the standard PDF fonts can't draw Arabic (pdfSafeText drops it).
 */
export async function qrPdf({ url, branchName, shortUrl }: { url: string; branchName: string; shortUrl: string }): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`MSM menu QR — ${pdfSafeText(branchName)}`);
  doc.setAuthor('Maison Samira Maatouk');
  doc.setCreator('MSM QR menu');
  const page = doc.addPage(A6);
  const [w, h] = A6;
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const centre = (text: string, y: number, font: typeof sans, size: number, color = brand) => {
    const safe = pdfSafeText(text);
    let s = size;
    while (s > 7 && font.widthOfTextAtSize(safe, s) > w - 40) s -= 0.5;
    page.drawText(safe, { x: (w - font.widthOfTextAtSize(safe, s)) / 2, y, size: s, font, color });
  };

  centre('Maison Samira Maatouk', h - 52, serif, 19);
  page.drawLine({ start: { x: w / 2 - 40, y: h - 64 }, end: { x: w / 2 + 40, y: h - 64 }, thickness: 0.8, color: gold });
  centre(branchName, h - 86, sansBold, 12, muted);
  centre('Scan for our menu', h - 116, sans, 13);

  const png = await doc.embedPng(await qrPng(url, 900));
  const size = 196;
  page.drawImage(png, { x: (w - size) / 2, y: h - 130 - size, width: size, height: size });

  centre(shortUrl, 40, sans, 10, muted);
  return doc.save();
}
