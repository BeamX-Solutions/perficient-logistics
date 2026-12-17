// The printable QR card for a partner apartment. Shared by the staff page
// (/partners/qr) and the `npm run partner-qr` command, so both make the same card.

import QRCode from 'qrcode';
import { partnerLink, slugify } from '../data/partners.ts';

// High error correction so a scuffed or partly covered print still scans.
export const QR_OPTIONS = {
  errorCorrectionLevel: 'H',
  margin: 2,
  color: { dark: '#111827', light: '#ffffff' },
} as const;

export const CARD_WIDTH = 600;
export const CARD_HEIGHT = 860;

export interface PartnerCard {
  name: string;
  slug: string;
  link: string;
  svg: string;
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** Long names get smaller type so they stay on the card. */
function nameFontSize(line: string) {
  return line.length > 40 ? 18 : line.length > 30 ? 21 : 24;
}

/** Null when the name has no letters or numbers to make a link from. */
export async function partnerCard(rawName: string): Promise<PartnerCard | null> {
  const name = rawName.trim().replace(/\s+/g, ' ');
  const slug = slugify(name);
  if (!slug) return null;
  const link = partnerLink(slug);

  const qrSvg = await QRCode.toString(link, { ...QR_OPTIONS, type: 'svg' });
  const viewBox = qrSvg.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 1 1';
  const qrInner = qrSvg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

  const W = CARD_WIDTH;
  const qrSize = 440;
  const forGuests = `For guests of ${name}`;
  const font = 'font-family="Arial, Helvetica, sans-serif" text-anchor="middle"';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${CARD_HEIGHT}" viewBox="0 0 ${W} ${CARD_HEIGHT}">
  <rect x="1" y="1" width="${W - 2}" height="${CARD_HEIGHT - 2}" rx="28" fill="#ffffff" stroke="#e5e7eb" stroke-width="2"/>
  <text x="${W / 2}" y="78" ${font} font-size="30" font-weight="700" fill="#1e40af">Perficient Logistics</text>
  <text x="${W / 2}" y="122" ${font} font-size="22" fill="#4b5563">Rides, airport transfers and chauffeurs</text>
  <svg x="${(W - qrSize) / 2}" y="160" width="${qrSize}" height="${qrSize}" viewBox="${viewBox}" shape-rendering="crispEdges">${qrInner}</svg>
  <text x="${W / 2}" y="668" ${font} font-size="36" font-weight="700" fill="#111827">Scan to book your ride</text>
  <text x="${W / 2}" y="720" ${font} font-size="${nameFontSize(forGuests)}" fill="#374151">${escape(forGuests)}</text>
  <text x="${W / 2}" y="800" ${font} font-size="18" fill="#6b7280">bookings.perficientlogisticsltd.com</text>
</svg>
`;
  return { name, slug, link, svg };
}
