import { formatPHP, listingUrl, photoCount, priceLabel, sqm } from "./format";
import { links, waHello } from "./links";
import type { Property, PropertyType } from "./types";

/** Just what a property card needs, so client-side grids don't receive whole listings. */
export type CardData =
  | {
      status: "coming-soon";
      id: string;
      type: PropertyType;
      shortTitle: string;
      image: string;
    }
  | {
      status: "for-sale" | "sold";
      id: string;
      type: PropertyType;
      featured: boolean;
      url: string;
      image: string;
      imageLarge: string;
      shortTitle: string;
      title: string;
      area: string;
      address: string;
      price: string;
      summary: string;
      photoCount: number;
      facts: { lot: string | null; homes: string | null; parking: string | null; pool: boolean };
      waLink: string;
    };

export function toCard(p: Property): CardData {
  if (p.status === "coming-soon") {
    return { status: p.status, id: p.id, type: p.type, shortTitle: p.shortTitle, image: p.image };
  }
  const fee = p.reservationFee ? ` · reservation ${formatPHP(p.reservationFee)}` : "";
  return {
    status: p.status,
    id: p.id,
    type: p.type,
    featured: !!p.featured,
    url: listingUrl(p),
    image: p.image,
    imageLarge: p.imageLarge,
    shortTitle: p.shortTitle,
    title: p.title,
    area: p.area,
    address: p.address,
    price: priceLabel(p),
    summary: `${p.summary} ${p.payment}${fee}.`,
    photoCount: photoCount(p),
    facts: {
      lot: p.lotArea ? sqm(p.lotArea) : null,
      homes: p.homesCount > 1 ? `${p.homesCount} homes` : null,
      parking: p.parking ? `≤ ${p.parking} cars` : null,
      pool: p.pool,
    },
    waLink: links.wa(waHello(p)),
  };
}
