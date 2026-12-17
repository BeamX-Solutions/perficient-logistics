// Make a QR code for a partner apartment.
//
//   npm run partner-qr -- "Lekki Heights Apartments"
//
// Writes to partner-qr/:
//   <slug>-card.svg  print-ready card: QR code, apartment name, "Scan to book your ride"
//   <slug>.png       the QR code alone, large, for printers or WhatsApp
//
// The code opens https://bookings.perficientlogisticsltd.com/?from=<slug>.
// It works straight away; listing the apartment in src/data/partners.ts
// (same slug) also fills in the guest's pickup address.

import { mkdir, writeFile } from 'node:fs/promises';
import QRCode from 'qrcode';

// Keep these two in step with src/data/partners.ts.
const SITE_URL = 'https://bookings.perficientlogisticsltd.com';
const slugify = (name) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

const name = process.argv.slice(2).join(' ').trim();
if (!name) {
  console.error('Usage: npm run partner-qr -- "Apartment Name"');
  process.exit(1);
}
const slug = slugify(name);
if (!slug) {
  console.error('The name needs at least one letter or number.');
  process.exit(1);
}

const link = `${SITE_URL}/?from=${slug}`;
// High error correction so a scuffed or partly covered print still scans.
const options = { errorCorrectionLevel: 'H', margin: 2, color: { dark: '#111827', light: '#ffffff' } };

const escape = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The QR as SVG, placed inside a card with the apartment's name underneath.
const qrSvg = await QRCode.toString(link, { ...options, type: 'svg' });
const viewBox = qrSvg.match(/viewBox="([^"]+)"/)[1];
const qrInner = qrSvg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

const W = 600;
const H = 860;
const qrSize = 440;
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" rx="28" fill="#ffffff" stroke="#e5e7eb" stroke-width="2"/>
  <text x="${W / 2}" y="78" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="#1e40af">Perficient Logistics</text>
  <text x="${W / 2}" y="122" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="#4b5563">Rides, airport transfers and chauffeurs</text>
  <svg x="${(W - qrSize) / 2}" y="160" width="${qrSize}" height="${qrSize}" viewBox="${viewBox}" shape-rendering="crispEdges">${qrInner}</svg>
  <text x="${W / 2}" y="668" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="36" font-weight="700" fill="#111827">Scan to book your ride</text>
  <text x="${W / 2}" y="720" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#374151">For guests of ${escape(name)}</text>
  <text x="${W / 2}" y="800" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="#6b7280">bookings.perficientlogisticsltd.com</text>
</svg>
`;

await mkdir('partner-qr', { recursive: true });
await writeFile(`partner-qr/${slug}-card.svg`, card);
await QRCode.toFile(`partner-qr/${slug}.png`, link, { ...options, width: 1200 });

console.log(`Apartment: ${name}`);
console.log(`Slug:      ${slug}`);
console.log(`Link:      ${link}`);
console.log(`Files:     partner-qr/${slug}-card.svg, partner-qr/${slug}.png`);
console.log('\nTo fill in guests\' pickup address, add this apartment to src/data/partners.ts with the same slug.');
