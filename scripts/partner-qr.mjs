// Make a QR code for a partner apartment from the command line.
// (Staff can do the same in a browser at /partners/qr.)
//
//   npm run partner-qr -- "Lekki Heights Apartments"
//
// Writes to partner-qr/:
//   <slug>-card.svg  print-ready card: QR code, apartment name, "Scan to book your ride"
//   <slug>.png       the QR code alone, large, for printers or WhatsApp
//
// Needs Node 22.18 or newer, which runs the shared TypeScript card code directly.

import { mkdir, writeFile } from 'node:fs/promises';
import QRCode from 'qrcode';
import { QR_OPTIONS, partnerCard } from '../src/lib/partnerCard.ts';

const card = await partnerCard(process.argv.slice(2).join(' '));
if (!card) {
  console.error('Usage: npm run partner-qr -- "Apartment Name"   (the name needs at least one letter or number)');
  process.exit(1);
}

await mkdir('partner-qr', { recursive: true });
await writeFile(`partner-qr/${card.slug}-card.svg`, card.svg);
await QRCode.toFile(`partner-qr/${card.slug}.png`, card.link, { ...QR_OPTIONS, width: 1200 });

console.log(`Apartment: ${card.name}`);
console.log(`Slug:      ${card.slug}`);
console.log(`Link:      ${card.link}`);
console.log(`Files:     partner-qr/${card.slug}-card.svg, partner-qr/${card.slug}.png`);
console.log("\nTo fill in guests' pickup address, add this apartment to src/data/partners.ts with the same slug.");
