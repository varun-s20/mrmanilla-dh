import type { IconName } from "@/components/Icon";

export type PropertyType = "House & Lot" | "Lot" | "Condominium";

export type Photo = {
  /** Full-size image, used in the lightbox, mosaic and large tiles. */
  src: string;
  /** Smaller crop, used for grid thumbnails. */
  thumb: string;
  alt: string;
  caption: string;
};

export type Room = {
  slug: string;
  label: string;
  photos: Photo[];
  /** Real photo of the room in its current condition, when there is one. */
  asIs?: Photo;
  /** Index into `photos` used as the room's cover tile. Defaults to 0. */
  cover?: number;
};

export type NearbyGroup = {
  key: string;
  label: string;
  icon: IconName;
  items: { name: string; note: string }[];
};

/** A live listing with its own page. */
export type Listing = {
  id: string;
  slug: string;
  status: "for-sale" | "sold";
  featured?: boolean;
  type: PropertyType;

  title: string;
  shortTitle: string;
  /** Two-line page heading; the second line is set in italics. */
  headline: [string, string];
  address: string;
  area: string;
  city: string;
  /** Breadcrumb trail after "Properties", e.g. ["Makati", "Bel-Air II"]. */
  crumbs: string[];

  /** Asking price in PHP. null shows "Price on request". */
  price: number | null;
  /** Short sales lines shown beside the price, e.g. "Price to sell fast!". */
  pitch?: string[];
  /** Show the "Submit your Letter of Intent" call to action. */
  acceptsLOI?: boolean;
  reservationFee: number | null;
  payment: string;
  negotiation: string;
  titleStatus: string;
  turnover: string;

  /** Lot area in sqm (null for condominiums or when unknown). */
  lotArea: number | null;
  orientation: string;
  floorArea: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  homesCount: number;
  homes: string;
  utilities: string;
  parking: number;
  pool: boolean;
  viewingNotice: string;

  /** Card thumbnail and the larger version used on featured cards. */
  image: string;
  imageLarge: string;

  /** One-line pitch on the featured card. */
  summary: string;
  lede: string;
  description: string;
  note: string;
  features: string[];
  /** Short lists for the printable fact sheet. */
  highlights: string[];
  locationHighlights: string[];
  /** Concept photos on the fact sheet strip: room slug + photo index. */
  factSheetStrip: { room: string; photo: number }[];
  stats: { value: string; label: string }[];
  nearby: NearbyGroup[];
  mapQuery: string;

  rooms: Room[];
  /** Gallery photos are digital renovation concepts, shown beside real "as it stands" photos. */
  conceptGallery: boolean;
  /** Indices into the flattened gallery shown in the mosaic at the top of the page. */
  mosaic: number[];
  /** Rooms shown in "Today & Tomorrow": room slug + photo index. */
  compare: { room: string; photo: number }[];

  seo: { title: string; description: string; ogTitle: string; ogDescription: string; ogImage: string };
};

/** A placeholder card for a listing that hasn't gone live yet. */
export type ComingSoon = {
  id: string;
  status: "coming-soon";
  type: PropertyType;
  shortTitle: string;
  area: string;
  image: string;
};

export type Property = Listing | ComingSoon;
export type PropertyStatus = Property["status"];
