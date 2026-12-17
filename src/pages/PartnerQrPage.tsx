import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LocationSearchInput, type LatLon } from '../components/BookingForm';
import { CARD_HEIGHT, CARD_WIDTH, partnerCard, type PartnerCard } from '../lib/partnerCard';
import { PARTNERS, cityFromState, partnerEntryCode } from '../data/partners';

// Staff page for making partner apartment QR codes: /partners/qr.
// Unlisted rather than signed in: it stores nothing and changes nothing; it
// only draws a code for a public booking link. Kept out of search results.

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The card as a PNG at print resolution (3x), for WhatsApp or a print shop. */
function cardPng(svg: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const scale = 3;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = CARD_WIDTH * scale;
      canvas.height = CARD_HEIGHT * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas unavailable'));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make PNG'))), 'image/png');
    };
    img.onerror = () => reject(new Error('Could not draw card'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function printCard(card: PartnerCard) {
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(`<!doctype html><html><head><title>${card.slug} QR card</title>
<style>@page{margin:12mm}body{margin:0;display:flex;justify-content:center}svg{width:100mm;height:auto}</style>
</head><body>${card.svg}<script>window.onload=()=>{window.print()}</` + `script></body></html>`);
  w.document.close();
  return true;
}

/** Small map with a pin on the chosen address, to confirm it's the right building. */
function MapPreview({ coords }: { coords: LatLon }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.Marker | null>(null);

  useEffect(() => {
    // Google Maps is already loaded: the coordinates came from its suggestions.
    if (!el.current || !window.google?.maps) return;
    const position = { lat: coords.lat, lng: coords.lon };
    if (!map.current) {
      map.current = new window.google.maps.Map(el.current, {
        center: position,
        zoom: 17,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      });
      marker.current = new window.google.maps.Marker({ map: map.current, position });
    } else {
      map.current.setCenter(position);
      marker.current?.setPosition(position);
    }
  }, [coords]);

  return <div ref={el} className="h-64 w-full rounded-xl border border-gray-200 bg-gray-100" aria-label="Map of the apartment" />;
}

export default function PartnerQrPage() {
  const [name, setName] = useState('');
  const [card, setCard] = useState<PartnerCard | null>(null);
  const [message, setMessage] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<LatLon | null>(null);
  const [entryMessage, setEntryMessage] = useState('');

  // Keep this page out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    const prevTitle = document.title;
    document.title = 'Partner QR codes – Perficient Logistics';
    return () => {
      meta.remove();
      document.title = prevTitle;
    };
  }, []);

  // Redraw the card as the name is typed.
  useEffect(() => {
    let stale = false;
    setMessage('');
    partnerCard(name)
      .then((c) => {
        if (!stale) setCard(c);
      })
      .catch((err) => {
        console.error('QR card failed:', err);
        if (!stale) setCard(null);
      });
    return () => {
      stale = true;
    };
  }, [name]);

  const listed = card ? PARTNERS.find((p) => p.slug === card.slug) : undefined;
  const city = cityFromState(coords?.state);
  const entry =
    card && coords
      ? partnerEntryCode({ slug: card.slug, name: card.name, city, address, lat: coords.lat, lon: coords.lon })
      : '';

  const copyEntry = async () => {
    try {
      await navigator.clipboard.writeText(entry);
      setEntryMessage('Copied. Send it to the developer to add the apartment.');
    } catch {
      setEntryMessage('Could not copy. Select the text and copy it instead.');
    }
  };

  const copyLink = async () => {
    if (!card) return;
    try {
      await navigator.clipboard.writeText(card.link);
      setMessage('Link copied.');
    } catch {
      setMessage('Could not copy. Select the link and copy it instead.');
    }
  };

  const downloadPng = async () => {
    if (!card) return;
    try {
      download(await cardPng(card.svg), `${card.slug}-qr-card.png`);
    } catch (err) {
      console.error(err);
      setMessage('Could not make the PNG here. Try "Download SVG" instead.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link to="/" aria-label="Perficient Logistics home">
            <img src="/logo--2--2.png" alt="Perficient Logistics" className="h-12 w-auto" />
          </Link>
          <span className="text-sm font-medium text-gray-500">Staff: partner QR codes</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid gap-8 md:grid-cols-[1fr_auto] md:items-start">
        <section className="min-w-0 bg-white rounded-2xl p-6 lg:p-8 shadow-sm border border-gray-200">
          <h1 className="text-2xl font-semibold text-gray-900">Make a QR code for a partner apartment</h1>
          <p className="mt-2 text-sm text-gray-600">
            Guests who scan it go straight to the booking form, and their booking is marked with the apartment's name
            so you can see which partner sent it.
          </p>

          <label className="block mt-6 text-sm font-medium text-gray-900" htmlFor="apartment-name">
            Apartment name
          </label>
          <input
            id="apartment-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Lekki Heights Apartments"
            autoComplete="off"
            className="mt-2 w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
          />
          <p className="mt-2 text-xs text-gray-500">
            Use the same name every time for the same apartment. The same name always makes the same code, so it's
            safe to come back and download it again.
          </p>

          {card && (
            <>
              <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm">
                <p className="text-gray-500">Booking link in this code</p>
                <p className="mt-1 font-mono text-gray-900 break-all select-all">{card.link}</p>
                <p className="mt-3 text-gray-600">
                  {listed?.address
                    ? `Listed: guests' pickup is filled in as ${listed.address}.`
                    : "Works now. To fill in guests' pickup address automatically, send the apartment's address to the developer."}
                </p>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={downloadPng}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Download card (PNG)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!printCard(card)) setMessage('Allow pop-ups for this site to print.');
                  }}
                  className="border border-gray-300 hover:border-gray-400 text-gray-900 px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Print card
                </button>
                <button
                  type="button"
                  onClick={() => download(new Blob([card.svg], { type: 'image/svg+xml' }), `${card.slug}-qr-card.svg`)}
                  className="border border-gray-300 hover:border-gray-400 text-gray-900 px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Download SVG (for print shops)
                </button>
                <button
                  type="button"
                  onClick={copyLink}
                  className="border border-gray-300 hover:border-gray-400 text-gray-900 px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Copy link
                </button>
              </div>
              {message && (
                <p role="status" className="mt-4 text-sm text-gray-700">
                  {message}
                </p>
              )}
              <p className="mt-6 text-xs text-gray-500">
                Before printing many, scan the card with your phone to check it opens the booking page.
              </p>

              <div className="mt-8 border-t border-gray-200 pt-6">
                <h2 className="text-lg font-semibold text-gray-900">Apartment address (optional)</h2>
                <p className="mt-1 text-sm text-gray-600">
                  Pick the apartment from the suggestions. Once the developer adds it, guests who scan the code get
                  this address filled in as their pickup. The QR code itself doesn't change.
                </p>
                <div className="mt-4">
                  <LocationSearchInput
                    value={address}
                    onChange={setAddress}
                    onCoordinatesChange={setCoords}
                    placeholder="Start typing the apartment's address"
                    showError={false}
                  />
                </div>
                {address && !coords && (
                  <p className="mt-2 text-sm text-amber-700">Choose the address from the list that appears as you type.</p>
                )}

                {coords && (
                  <div className="mt-4 space-y-4">
                    <MapPreview coords={coords} />
                    <p className="text-sm text-gray-600">Check the pin is on the right building before sending.</p>
                    {!city && (
                      <p className="text-sm text-amber-700">
                        This address isn't in Lagos or Abuja{coords.state ? ` (it's in ${coords.state})` : ''}. Our
                        bookings run in Lagos and Abuja, so check it's the right place.
                      </p>
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-900">Details to send to the developer</p>
                      <pre className="mt-2 overflow-x-auto rounded-xl bg-gray-900 p-4 text-xs leading-relaxed text-gray-100 select-all">
                        {entry}
                      </pre>
                      <button
                        type="button"
                        onClick={copyEntry}
                        className="mt-3 border border-gray-300 hover:border-gray-400 text-gray-900 px-6 py-3 rounded-lg font-medium transition-colors"
                      >
                        Copy details
                      </button>
                      {entryMessage && (
                        <p role="status" className="mt-2 text-sm text-gray-700">
                          {entryMessage}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        <section aria-label="Card preview" className="md:w-[340px]">
          {card ? (
            <div
              className="w-full max-w-[340px] mx-auto [&>svg]:w-full [&>svg]:h-auto shadow-sm rounded-[18px]"
              // The card is built by partnerCard(), which escapes the apartment name.
              dangerouslySetInnerHTML={{ __html: card.svg }}
            />
          ) : (
            <div className="aspect-[600/860] w-full max-w-[340px] mx-auto rounded-[18px] border-2 border-dashed border-gray-300 flex items-center justify-center p-8 text-center text-sm text-gray-500">
              Type an apartment name to see its card here.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
