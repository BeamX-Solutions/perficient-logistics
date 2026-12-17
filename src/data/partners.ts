// Partner apartments whose guests book through a QR code.
//
// Each apartment's QR code opens https://bookings.perficientlogisticsltd.com/?from=<slug>.
// Make one with:  npm run partner-qr -- "Apartment Name"
//
// A QR code works as soon as it is printed, even before the apartment is listed
// here: bookings are tagged "Booked via: <name>" from the link alone. Adding the
// apartment below (address and, ideally, map position) also fills in the
// guest's pickup address for them. The slug must match the one in the link.

export const SITE_URL = 'https://bookings.perficientlogisticsltd.com';

export interface Partner {
  /** Short id used in the link, e.g. "lekki-heights". Never change it once printed. */
  slug: string;
  name: string;
  city?: 'Lagos' | 'Abuja';
  /** Pickup address filled in for the guest. */
  address?: string;
  /** Map position of the address, so the trip distance can be worked out. */
  lat?: number;
  lon?: number;
}

export const PARTNERS: Partner[] = [
  // Example:
  // {
  //   slug: 'lekki-heights',
  //   name: 'Lekki Heights Apartments',
  //   city: 'Lagos',
  //   address: '12 Admiralty Way, Lekki Phase 1, Lagos',
  //   lat: 6.4474,
  //   lon: 3.4721,
  // },
];

/** "Lekki Heights Apartments" -> "lekki-heights-apartments" */
export function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // "Àjọkẹ́" -> "Ajoke": drop accents rather than splitting on them
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');
}

/** "lekki-heights" -> "Lekki Heights", for apartments not yet listed. */
function nameFromSlug(slug: string) {
  return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** The apartment a link points to, listed or not. Null for a missing or malformed slug. */
export function partnerFromSlug(raw: string | null | undefined): Partner | null {
  const slug = slugify(raw ?? '');
  if (!slug) return null;
  return PARTNERS.find((p) => p.slug === slug) ?? { slug, name: nameFromSlug(slug) };
}

export const partnerLink = (slug: string) => `${SITE_URL}/?from=${encodeURIComponent(slug)}`;

/** One line for the booking record and the staff email. */
export const partnerSummary = (p: Partner) => `Booked via: ${p.name} (apartment QR code)`;

// Remember the apartment for the visit, so a refresh or a trip to the terms page keeps it.
const KEY = 'perficient-partner';

export function rememberPartner(p: Partner) {
  try {
    sessionStorage.setItem(KEY, p.slug);
  } catch {
    // Storage can be blocked in private mode; the tag then lasts until the page reloads.
  }
}

export function rememberedPartner(): Partner | null {
  try {
    return partnerFromSlug(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Which of our cities a Google state name is in ("Lagos", "Abuja (FCT)"), if either. */
export function cityFromState(state: string | undefined): Partner['city'] {
  if (state === 'Lagos') return 'Lagos';
  if (state === 'Abuja (FCT)') return 'Abuja';
  return undefined;
}

/** The apartment as a ready-to-paste entry for PARTNERS above (made on the /partners/qr page). */
export function partnerEntryCode(p: Partner): string {
  const lines = [`slug: ${JSON.stringify(p.slug)},`, `name: ${JSON.stringify(p.name)},`];
  if (p.city) lines.push(`city: ${JSON.stringify(p.city)},`);
  if (p.address) lines.push(`address: ${JSON.stringify(p.address)},`);
  if (p.lat != null && p.lon != null) lines.push(`lat: ${p.lat.toFixed(6)},`, `lon: ${p.lon.toFixed(6)},`);
  return ['  {', ...lines.map((l) => `    ${l}`), '  },'].join('\n');
}
