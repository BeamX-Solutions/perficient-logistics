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

/** Split a long line into two of similar length, at a space. */
function wrap(text: string, max = 36): string[] {
  if (text.length <= max) return [text];
  const words = text.split(' ');
  let best = [text];
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      best = [a, b];
      bestDiff = diff;
    }
  }
  return best;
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
  const font = 'font-family="Arial, Helvetica, sans-serif" text-anchor="middle"';
  // Long names wrap onto two lines and, if still long, get smaller type and are fitted to the card width.
  const lines = wrap(`For guests of ${name}`);
  const longest = Math.max(...lines.map((l) => l.length));
  const size = longest > 40 ? 20 : 24;
  const fit = (l: string) => (l.length * size * 0.52 > W - 60 ? ` textLength="${W - 60}" lengthAdjust="spacingAndGlyphs"` : '');
  const nameLines = lines
    .map((l, i) => `<text x="${W / 2}" y="${(lines.length === 1 ? 720 : 708) + i * (size + 8)}" ${font} font-size="${size}" fill="#374151"${fit(l)}>${escape(l)}</text>`)
    .join('\n  ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${CARD_HEIGHT}" viewBox="0 0 ${W} ${CARD_HEIGHT}">
  <rect x="1" y="1" width="${W - 2}" height="${CARD_HEIGHT - 2}" rx="28" fill="#ffffff" stroke="#e5e7eb" stroke-width="2"/>
  <text x="${W / 2}" y="78" ${font} font-size="30" font-weight="700" fill="#1e40af">Perficient Logistics</text>
  <text x="${W / 2}" y="122" ${font} font-size="22" fill="#4b5563">Rides, airport transfers and chauffeurs</text>
  <svg x="${(W - qrSize) / 2}" y="160" width="${qrSize}" height="${qrSize}" viewBox="${viewBox}" shape-rendering="crispEdges">${qrInner}</svg>
  <text x="${W / 2}" y="668" ${font} font-size="36" font-weight="700" fill="#111827">Scan to book your ride</text>
  ${nameLines}
  <text x="${W / 2}" y="808" ${font} font-size="18" fill="#6b7280">bookings.perficientlogisticsltd.com</text>
</svg>
`;
  return { name, slug, link, svg };
}
