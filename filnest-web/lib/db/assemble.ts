/* Turns database rows into the Listing / ComingSoon shapes the pages already use, so no page
   needs to know about the database. Pure functions: no I/O. */
import { NEARBY_GROUPS } from "@/lib/nearby";
import { photoUrl } from "@/lib/supabase/config";
import type { ComingSoon, Listing, NearbyGroup, Photo, Property, Room } from "@/lib/types";
import type { Json, PhotoRow, PropertyRow, RoomRow } from "./types";

const byPosition = <T extends { position: number; created_at: string }>(a: T, b: T) =>
  a.position - b.position || a.created_at.localeCompare(b.created_at);

const isObj = (v: Json | undefined): v is { [key: string]: Json | undefined } =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: Json | undefined) => (typeof v === "string" ? v.trim() : "");

export function parseStats(json: Json): Listing["stats"] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((s) => (isObj(s) && str(s.value) && str(s.label) ? [{ value: str(s.value), label: str(s.label) }] : []));
}

export function parseNearby(json: Json): NearbyGroup[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((g) => {
    if (!isObj(g)) return [];
    const def = NEARBY_GROUPS.find((d) => d.key === g.key);
    if (!def || !Array.isArray(g.items)) return [];
    const items = g.items.flatMap((it) => (isObj(it) && str(it.name) ? [{ name: str(it.name), note: str(it.note) }] : []));
    return items.length ? [{ key: def.key, label: def.label, icon: def.icon, items }] : [];
  });
}

/** Stored photos can be several MB; share previews get a 1200px copy from the image optimiser. */
const socialImage = (url: string) => (/^https?:\/\//.test(url) ? `/_next/image?url=${encodeURIComponent(url)}&w=1200&q=75` : url);

function toPhoto(row: PhotoRow, fallbackAlt: string): Photo {
  const url = photoUrl(row.storage_path);
  return { src: url, thumb: url, alt: row.alt || fallbackAlt, caption: row.caption };
}

type Grouped = { rooms: RoomRow[]; photos: PhotoRow[] };

/** Builds every published property, in display order. Drafts are skipped. */
export function assembleProperties(properties: PropertyRow[], rooms: RoomRow[], photos: PhotoRow[]): Property[] {
  const byProperty = new Map<string, Grouped>();
  for (const p of properties) byProperty.set(p.id, { rooms: [], photos: [] });
  for (const r of rooms) byProperty.get(r.property_id)?.rooms.push(r);
  for (const ph of photos) byProperty.get(ph.property_id)?.photos.push(ph);

  return [...properties]
    .filter((p) => p.status !== "draft")
    .sort((a, b) => Number(b.featured) - Number(a.featured) || byPosition(a, b))
    .map((p) => toProperty(p, byProperty.get(p.id) ?? { rooms: [], photos: [] }));
}

export function toProperty(row: PropertyRow, { rooms: roomRows, photos: photoRows }: Grouped): Property {
  const photoById = new Map(photoRows.map((ph) => [ph.id, ph]));

  if (row.status === "coming-soon") {
    const cover = row.cover_photo_id ? photoById.get(row.cover_photo_id) : undefined;
    const coming: ComingSoon = {
      id: row.id,
      status: "coming-soon",
      type: row.type,
      shortTitle: row.short_title,
      area: row.area || "Coming soon",
      image: row.placeholder_image ? photoUrl(row.placeholder_image) : cover ? photoUrl(cover.storage_path) : "",
    };
    return coming;
  }

  const sortedRooms = [...roomRows].sort(byPosition);
  const sortedPhotos = [...photoRows].sort(byPosition);
  const where = `${row.short_title}, ${row.area}`;

  // Rooms without gallery photos are left out: every tile needs a picture.
  const built: { room: Room; ids: string[] }[] = sortedRooms.flatMap((r) => {
    const gallery = sortedPhotos.filter((ph) => ph.room_id === r.id && ph.kind === "gallery");
    if (!gallery.length) return [];
    const asIs = sortedPhotos.find((ph) => ph.room_id === r.id && ph.kind === "as-is");
    const coverIdx = gallery.findIndex((ph) => ph.id === r.cover_photo_id);
    const fallbackAlt = row.concept_gallery ? `${r.label} renovation concept, ${where}` : `${r.label}, ${where}`;
    return [
      {
        ids: gallery.map((ph) => ph.id),
        room: {
          slug: r.slug,
          label: r.label,
          photos: gallery.map((ph) => toPhoto(ph, fallbackAlt)),
          asIs: asIs ? toPhoto(asIs, `${r.label} as it is today, ${row.address || where}`) : undefined,
          cover: coverIdx > 0 ? coverIdx : undefined,
        },
      },
    ];
  });

  const rooms = built.map((b) => b.room);
  // Where each gallery photo sits: its room, its index in the room, its index in the whole gallery.
  const located = new Map<string, { room: Room; inRoom: number; flat: number }>();
  let flat = 0;
  for (const b of built) b.ids.forEach((id, inRoom) => located.set(id, { room: b.room, inRoom, flat: flat++ }));
  const coverOf = (r: Room) => r.cover ?? 0;
  const flatIndexOfCover = (r: Room) => {
    let n = 0;
    for (const x of rooms) {
      if (x === r) return n + coverOf(r);
      n += x.photos.length;
    }
    return 0;
  };
  const picks = (ids: string[]) => ids.flatMap((id) => (located.has(id) ? [located.get(id)!] : []));

  const mosaicPicks = picks(row.mosaic).map((x) => x.flat);
  const mosaic = mosaicPicks.length ? mosaicPicks : rooms.slice(0, 5).map(flatIndexOfCover);

  const comparePicks = picks(row.compare)
    .filter((x) => x.room.asIs)
    .map((x) => ({ room: x.room.slug, photo: x.inRoom }));
  const compare = comparePicks.length
    ? comparePicks
    : rooms.filter((r) => r.asIs).slice(0, 6).map((r) => ({ room: r.slug, photo: coverOf(r) }));

  const stripPicks = picks(row.fact_sheet).map((x) => ({ room: x.room.slug, photo: x.inRoom }));
  const factSheetStrip = stripPicks.length
    ? stripPicks
    : (rooms.length > 4 ? rooms.slice(1, 5) : rooms.slice(0, 4)).map((r) => ({ room: r.slug, photo: coverOf(r) }));

  const coverRow = row.cover_photo_id ? photoById.get(row.cover_photo_id) : undefined;
  const firstCover = rooms[0]?.photos[coverOf(rooms[0])]?.src;
  const image = coverRow ? photoUrl(coverRow.storage_path) : firstCover ?? photoUrl(row.placeholder_image);

  const title = row.title || row.short_title;
  const seoTitle = row.seo_title || [title, row.area].filter(Boolean).join(" — ");
  const listing: Listing = {
    id: row.id,
    slug: row.slug,
    status: row.status === "sold" ? "sold" : "for-sale",
    featured: row.featured,
    type: row.type,

    title,
    shortTitle: row.short_title,
    headline: [row.headline || title, row.headline_em],
    address: row.address,
    area: row.area,
    city: row.city,
    crumbs: row.crumbs,

    price: row.price,
    pitch: row.pitch,
    acceptsLOI: row.accepts_loi,
    reservationFee: row.reservation_fee,
    payment: row.payment,
    negotiation: row.negotiation,
    titleStatus: row.title_status,
    turnover: row.turnover,

    lotArea: row.lot_area,
    orientation: row.orientation,
    floorArea: row.floor_area,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    homesCount: row.homes_count,
    homes: row.homes,
    utilities: row.utilities,
    parking: row.parking,
    pool: row.pool,
    viewingNotice: row.viewing_notice,

    image,
    imageLarge: image,

    summary: row.summary,
    lede: row.lede,
    description: row.description,
    note: row.note,
    features: row.features,
    highlights: row.highlights,
    locationHighlights: row.location_highlights,
    factSheetStrip,
    stats: parseStats(row.stats),
    nearby: parseNearby(row.nearby),
    mapQuery: row.map_query || row.address,

    rooms,
    conceptGallery: row.concept_gallery,
    mosaic,
    compare,

    seo: {
      title: seoTitle,
      description: row.seo_description || row.summary,
      ogTitle: row.og_title || seoTitle,
      ogDescription: row.og_description || row.seo_description || row.summary,
      ogImage: row.og_image ? photoUrl(row.og_image) : socialImage(image),
    },
  };
  return listing;
}
