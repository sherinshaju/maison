// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { qrPdf, qrPng, qrSvg } from './render';

const url = 'https://menu.msm.ae/galleria?src=qr';

describe('QR rendering', () => {
  it('renders an SVG in the brand colour without fixed size', async () => {
    const svg = await qrSvg(url);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.toLowerCase()).toContain('#0e3b2c');
    expect(svg).toContain('viewBox');
  });

  it('renders a PNG of the requested width', async () => {
    const png = await qrPng(url, 300);
    expect([...png.subarray(1, 4)].map((c) => String.fromCharCode(c)).join('')).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(300);
  });

  it('renders a one-page A6 PDF, even with an Arabic branch name', async () => {
    const bytes = await qrPdf({ url, branchName: 'Galleria غاليريا', shortUrl: 'menu.msm.ae/galleria' });
    expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe('%PDF-');
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(Math.round(width)).toBe(298);
    expect(Math.round(height)).toBe(420);
  });
});
