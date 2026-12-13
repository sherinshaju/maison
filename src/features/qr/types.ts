export type QrItem = {
  id: string;
  slug: string;
  name: string;
  status: 'active' | 'inactive';
  /** What the QR encodes: permanent URL + ?src=qr */
  target: string;
  /** The permanent menu link to copy and share. */
  url: string;
  svg: string;
  version: number;
  generatedAt: string | null;
};
