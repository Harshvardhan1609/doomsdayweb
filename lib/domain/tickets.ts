import crypto from 'node:crypto';
import QRCode from 'qrcode';

/**
 * Generates an opaque 128-bit cryptographically random token in base64url encoding.
 * Only SHA-256(token) is stored in the database; the QR payload embeds ZERO PII.
 */
export function generateOpaqueTicketToken(): string {
  return crypto.randomBytes(16).toString('base64url');
}

export function hashTicketToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

export function generateTicketCode(editionYear = 2026): string {
  const token = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SINV-${editionYear}-${token}`;
}

export function buildOpaqueQrPayload(token: string): string {
  return `sinv1:${token}`;
}

export async function generateQrSvgMarkup(opaquePayload: string): Promise<string> {
  return QRCode.toString(opaquePayload, {
    type: 'svg',
    margin: 1,
    width: 192,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0A0D0C',
      light: '#FFFFFF',
    },
  });
}

export function formatInrFromPaise(paise: number): string {
  const inr = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(inr);
}
