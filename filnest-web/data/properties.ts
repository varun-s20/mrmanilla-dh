/* Seed data. Listings now live in Supabase and are edited in /admin. This file is used:
   - by scripts/seed.ts, to fill a new database (photos are uploaded to Storage), and
   - as read-only fallback data when Supabase isn't configured (local work, CI). Production on
     Vercel refuses to run without the database (see lib/properties.ts).
   Editing it does not change the live site once the database is seeded. */
import type { Listing, Photo, Property, Room } from "@/lib/types";

/* ---------- Bel-Air II photos ----------
   Photos live in /public/images/property/<room>/belair-<room>-NNN-c.jpg (full) and -cs.jpg (thumb).
   The numbers match the files the client sent, room by room. */
const BEL_AIR_ROOMS: { slug: string; label: string; files: number[]; asIs: string; cover?: number }[] = [
  { slug: "front-house", label: "Front House", files: [1, 2, 3, 4, 5, 6, 7, 8, 9], asIs: "front-house", cover: 4 },
  { slug: "kitchen", label: "Kitchen", files: [10, 11, 12, 13, 14, 15], asIs: "kitchen", cover: 2 },
  { slug: "living-room", label: "Living Room", files: [16, 17, 18, 19, 20, 21], asIs: "living-room" },
  { slug: "master-bedroom", label: "Master Bedroom", files: [22, 23, 24, 25, 26, 27], asIs: "master-bedroom" },
  { slug: "main-room", label: "Main Bedroom", files: [28, 29, 30, 31, 32], asIs: "main-bedroom" },
  { slug: "dining-room", label: "Dining Room", files: [33, 34, 35, 36, 37, 38, 39, 40], asIs: "dining-room" },
  { slug: "patio", label: "Patio", files: [41, 42, 43, 44, 45], asIs: "patio", cover: 1 },
  { slug: "guest-house", label: "Guest House", files: [46, 47, 48, 49, 50], asIs: "guest-house" },
  { slug: "guest-room", label: "Guest Room", files: [51, 52, 53, 54, 55], asIs: "guest-room" },
  { slug: "small-room", label: "Small Bedroom", files: [56, 57, 58, 59, 60, 61, 62, 63], asIs: "small-bedroom" },
  { slug: "large-room", label: "Large Bedroom", files: [65, 66, 67, 68, 69], asIs: "large-bedroom" },
];

const pad = (n: number) => String(n).padStart(3, "0");

function belAirRooms(shortTitle: string, area: string, address: string): Room[] {
  return BEL_AIR_ROOMS.map((r) => {
    const photos: Photo[] = r.files.map((n, i) => ({
      src: `/images/property/${r.slug}/belair-${r.slug}-${pad(n)}-c.jpg`,
      thumb: `/images/property/${r.slug}/belair-${r.slug}-${pad(n)}-cs.jpg`,
      alt: `${r.label} renovation concept ${i + 1}, ${shortTitle}, ${area}`,
      caption: `Renovation concept ${i + 1} of ${r.files.length} — furnishings and finishes shown are not included.`,
    }));
    const asIsSrc = `/images/property/as-is/as-is-${r.asIs}.jpg`;
    return {
      slug: r.slug,
      label: r.label,
      cover: r.cover,
      photos,
      asIs: {
        src: asIsSrc,
        thumb: asIsSrc,
        alt: `${r.label} as it is today, ${address}`,
        caption: "As it stands today — actual current condition",
      },
    };
  });
}

const belAirBase = {
  shortTitle: "Bel-Air II Family Home",
  area: "Bel-Air II, Makati",
  address: "34 Comet St., Bel-Air II, Makati City",
};

const belAir: Listing = {
  id: "bel-air-ii-comet",
  slug: "bel-air-ii-makati-house-and-lot",
  status: "for-sale",
  featured: true,
  type: "House & Lot",

  title: "Rare Family Home & Prime Investment Opportunity",
  ...belAirBase,
  headline: ["A Rare Family Home", "& Prime Investment."],
  city: "Makati City",
  crumbs: ["Makati", "Bel-Air II"],

  // Confirmed by the client on 27 Nov 2026: ₱165,700,000 (one hundred sixty-five million seven hundred thousand).
  price: 165_700_000,
  // Client's lines (27 Nov 2026), shown beside the price.
  pitch: ["Price to sell fast!", "Lowest price in Bel-Air Subdivision!"],
  acceptsLOI: true,
  reservationFee: 3_000_000,
  payment: "Cash purchase only",
  negotiation: "Letter of Intent",
  titleStatus: "Clean title",
  turnover: "Within 1 month",

  lotArea: 502,
  orientation: "East-facing end lot",
  floorArea: null, // TODO (client): confirm floor area
  bedrooms: null, // TODO (client): confirm bedroom count
  bathrooms: null, // TODO (client): confirm bathroom count
  homesCount: 2,
  homes: "Main house + guest house",
  utilities: "Separate water & electric",
  parking: 11,
  pool: true,
  viewingNotice: "By appointment only — please book at least 3 days in advance.",

  image: "/images/property/front-house/belair-front-house-005-cs.jpg",
  imageLarge: "/images/property/front-house/belair-front-house-005-c.jpg",

  summary: "Main house and separate guest house on a 502 sqm east-facing end lot in a 24/7 secured gated village.",
  lede: "Own a rare property in one of Makati's most prestigious gated communities — perfect for growing families, investors and developers looking to renovate, modernise or redevelop a premium address.",
  description:
    "The property combines a main house and a separate guest house on a single 502 sqm east-facing end lot — two homes with their own water and electric utilities, a private swimming pool, spacious and flexible living areas, and parking for up to eleven cars. It is an excellent redevelopment opportunity, with potential to build two 3-storey homes, subject to applicable regulations.",
  note: "This is an existing home being offered in its current condition, ideal for buyers looking to renovate, modernise or redevelop while securing a premium address in Bel-Air II, Makati.",
  features: [
    "Lot area 502 sqm (east-facing end lot)",
    "Main house + guest house",
    "2 separate homes on one property",
    "Separate water & electric utilities",
    "Up to 11 parking spaces",
    "Private swimming pool",
    "Spacious & flexible living areas",
    "Ideal for renovation or modernisation",
    "Redevelopment potential — two 3-storey homes, subject to applicable regulations",
    "Exclusive 24/7 secured gated community",
  ],
  highlights: [
    "2 separate homes on one property",
    "Spacious & flexible living areas",
    "Ideal for renovation or modernisation",
    "Redevelopment potential: two 3-storey homes, subject to applicable regulations",
  ],
  locationHighlights: [
    "Bel-Air II, Makati — exclusive 24/7 secured gated community",
    "Walking distance to Makati Medical Center",
    "Minutes from Greenbelt, Glorietta, Landmark & Makati CBD",
  ],
  factSheetStrip: [
    { room: "kitchen", photo: 2 },
    { room: "living-room", photo: 0 },
    { room: "patio", photo: 1 },
    { room: "guest-house", photo: 1 },
  ],
  stats: [
    { value: "502 sqm", label: "Lot area" },
    { value: "East", label: "Facing end lot" },
    { value: "Two", label: "Separate homes" },
    { value: "Eleven", label: "Parking spaces" },
    { value: "Clean", label: "Title" },
  ],
  nearby: [
    {
      key: "health", label: "Health", icon: "hospital",
      items: [
        { name: "Makati Medical Center", note: "Walking distance" },
        { name: "Medical Plaza Makati", note: "Approx. 10 min" },
        { name: "St. Luke's Medical Center, BGC", note: "Approx. 20–25 min" },
      ],
    },
    {
      key: "malls", label: "Shopping", icon: "bag",
      items: [
        { name: "Greenbelt & Glorietta", note: "Minutes away" },
        { name: "Landmark & SM Makati", note: "Minutes away" },
        { name: "Century City Mall", note: "Approx. 5 min" },
        { name: "Power Plant Mall, Rockwell", note: "Approx. 5–12 min" },
        { name: "Ayala Triangle Gardens", note: "Approx. 10 min" },
      ],
    },
    {
      key: "schools", label: "Schools", icon: "school",
      items: [
        { name: "Asian Institute of Management", note: "Makati CBD" },
        { name: "Ateneo Graduate School of Business", note: "Rockwell" },
        { name: "Don Bosco Technical Institute", note: "Makati" },
        { name: "Colegio San Agustin – Makati", note: "Dasmariñas Village" },
        { name: "Assumption College San Lorenzo", note: "San Lorenzo" },
        { name: "Mapúa University Makati", note: "Makati" },
      ],
    },
    {
      key: "roads", label: "Access", icon: "road",
      items: [
        { name: "Makati Avenue & Jupiter Street", note: "Nearby" },
        { name: "Makati CBD / Ayala Avenue", note: "Minutes away" },
        { name: "Kalayaan Avenue to BGC", note: "Approx. 15–25 min" },
        { name: "EDSA & Buendia (Gil Puyat)", note: "Nearby" },
        { name: "NAIA airport", note: "Approx. 30–45 min" },
      ],
    },
  ],
  mapQuery: "Comet St, Bel-Air, Makati, Metro Manila",

  rooms: belAirRooms(belAirBase.shortTitle, belAirBase.area, belAirBase.address),
  conceptGallery: true,
  mosaic: [4, 11, 15, 33, 41],
  compare: [
    { room: "front-house", photo: 0 },
    { room: "kitchen", photo: 2 },
    { room: "living-room", photo: 0 },
    { room: "patio", photo: 1 },
    { room: "dining-room", photo: 0 },
    { room: "guest-house", photo: 0 },
  ],

  seo: {
    title: "House & Lot for Sale, 34 Comet St., Bel-Air II, Makati — 502 sqm",
    description:
      "502 sqm east-facing end lot in Bel-Air II, Makati: main house + guest house, separate utilities, private pool, up to 11 parking, clean title. Cash purchase, LOI, turnover within 1 month. 68 photos by room.",
    ogTitle: "For Sale: 502 sqm Family Home & Guest House — Bel-Air II, Makati",
    ogDescription: "Two homes on one property, private pool, up to 11 parking, clean title. Viewing by appointment — direct buyers only.",
    ogImage: "/images/social/og-bel-air.jpg",
  },
};

/* Stock photos for the "coming soon" slots live in /public/images/stock. They are missing from the
   original repo; until they're added, the cards show a navy gradient. */
export const PROPERTIES: Property[] = [
  belAir,
  { id: "slot-2", status: "coming-soon", type: "House & Lot", shortTitle: "Next listing — Metro Manila", area: "Coming soon", image: "/images/stock/plsm-modern-tropical-home.jpg" },
  { id: "slot-3", status: "coming-soon", type: "House & Lot", shortTitle: "Next listing — Metro Manila", area: "Coming soon", image: "/images/stock/plsm-pool-home.jpg" },
  { id: "slot-4", status: "coming-soon", type: "Lot", shortTitle: "Next listing — Metro Manila", area: "Coming soon", image: "/images/stock/plsm-village-street.jpg" },
  { id: "slot-5", status: "coming-soon", type: "Condominium", shortTitle: "Next listing — Makati", area: "Coming soon", image: "/images/stock/plsm-makati-towers.jpg" },
  { id: "slot-6", status: "coming-soon", type: "Condominium", shortTitle: "Next listing — Makati", area: "Coming soon", image: "/images/stock/plsm-makati-skyline-day.jpg" },
];
