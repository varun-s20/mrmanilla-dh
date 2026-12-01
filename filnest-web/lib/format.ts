import type { Listing } from "./types";

const php = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** 3000000 -> "₱3,000,000" */
export const formatPHP = (n: number) => `₱${php.format(n)}`;

export const priceLabel = (p: Pick<Listing, "price">) =>
  p.price ? formatPHP(p.price) : "Price on request";

export const listingUrl = (p: Pick<Listing, "slug">) => `/properties/${p.slug}`;

export const photoCount = (p: Pick<Listing, "rooms">) =>
  p.rooms.reduce((n, r) => n + r.photos.length, 0);

const area = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** 502 -> "502 sqm" (with a non-breaking space); null -> "On request". */
export const sqm = (n: number | null) => (n ? `${area.format(n)}\u00a0sqm` : "On request");
