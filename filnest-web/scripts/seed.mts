/* Loads the bundled listings (data/properties.ts) into Supabase and uploads their photos.

   npm run db:seed              add listings that aren't in the database yet
   npm run db:seed -- --force   replace them (deletes and re-creates those listings and photos)
   npm run db:seed -- --dry-run check the data and photo files without touching Supabase

   Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local. Run the migration in
   supabase/migrations first. Runs on Node 24 directly (no build step). */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { PROPERTIES } from "../data/properties.ts";
import type { Database, Json } from "../lib/db/types.ts";

const BUCKET = "listing-photos";
const args = new Set(process.argv.slice(2));
const force = args.has("--force");
const dryRun = args.has("--dry-run");
const publicDir = path.resolve(import.meta.dirname, "../public");

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!dryRun && (!url || !secret)) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first (see README).");
  process.exit(1);
}
const db = dryRun ? null : createClient<Database>(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

/** Width and height from a JPEG's frame header (no image library needed). */
function jpegSize(buf: Buffer): { width: number; height: number } | null {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    // SOF0–SOF15 except DHT (C4), JPG (C8) and DAC (CC) carry the frame size.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

async function readPhoto(src: string) {
  const file = path.join(publicDir, src);
  const buf = await readFile(file);
  const size = jpegSize(buf);
  if (!size) throw new Error(`Not a JPEG or unreadable: ${src}`);
  return { buf, ...size };
}

type Res<T> = { data: T; error: { message: string } | null };

/** Result data, or throws with a readable message. */
function check<T>(res: Res<T>, what: string): NonNullable<T> {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  if (res.data === null || res.data === undefined) throw new Error(`${what}: no data returned`);
  return res.data;
}

/** Like check(), but "not found" is a normal answer. */
function maybe<T>(res: Res<T>, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

async function removeProperty(id: string) {
  const photos = check(await db!.from("photos").select("storage_path").eq("property_id", id), "read photos");
  maybe(await db!.from("properties").delete().eq("id", id), "delete listing");
  const paths = photos.map((p) => p.storage_path).filter((p) => !p.startsWith("/"));
  for (let i = 0; i < paths.length; i += 100) await db!.storage.from(BUCKET).remove(paths.slice(i, i + 100));
}

async function upload(storagePath: string, buf: Buffer) {
  const { error } = await db!.storage.from(BUCKET).upload(storagePath, buf, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
  if (error) throw new Error(`upload ${storagePath}: ${error.message}`);
}

let photoTotal = 0;

for (const [position, p] of PROPERTIES.entries()) {
  const slug = p.status === "coming-soon" ? `coming-soon-${p.id}`.toLowerCase().replace(/[^a-z0-9-]/g, "-") : p.slug;

  if (!dryRun) {
    const existing = maybe(await db!.from("properties").select("id").eq("slug", slug).maybeSingle(), "look up listing");
    if (existing && !force) {
      console.log(`• ${slug}: already in the database, skipped (use --force to replace)`);
      continue;
    }
    if (existing) {
      await removeProperty(existing.id);
      console.log(`• ${slug}: removed the old copy`);
    }
  }

  if (p.status === "coming-soon") {
    if (!dryRun) {
      maybe(
        await db!.from("properties").insert({ slug, status: "coming-soon", type: p.type, short_title: p.shortTitle, area: p.area, placeholder_image: p.image, position }),
        `insert ${slug}`,
      );
    }
    console.log(`• ${slug}: coming-soon card`);
    continue;
  }

  // ---- A full listing ----
  const row = {
    slug,
    status: p.status,
    featured: Boolean(p.featured),
    position,
    type: p.type,
    title: p.title,
    short_title: p.shortTitle,
    headline: p.headline[0],
    headline_em: p.headline[1],
    address: p.address,
    area: p.area,
    city: p.city,
    crumbs: p.crumbs,
    price: p.price,
    pitch: p.pitch ?? [],
    accepts_loi: Boolean(p.acceptsLOI),
    reservation_fee: p.reservationFee,
    payment: p.payment,
    negotiation: p.negotiation,
    title_status: p.titleStatus,
    turnover: p.turnover,
    lot_area: p.lotArea,
    orientation: p.orientation,
    floor_area: p.floorArea,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    homes_count: p.homesCount,
    homes: p.homes,
    utilities: p.utilities,
    parking: p.parking,
    pool: p.pool,
    viewing_notice: p.viewingNotice,
    summary: p.summary,
    lede: p.lede,
    description: p.description,
    note: p.note,
    features: p.features,
    highlights: p.highlights,
    location_highlights: p.locationHighlights,
    stats: p.stats as Json,
    nearby: p.nearby as unknown as Json,
    map_query: p.mapQuery,
    concept_gallery: p.conceptGallery,
    seo_title: p.seo.title,
    seo_description: p.seo.description,
    og_title: p.seo.ogTitle,
    og_description: p.seo.ogDescription,
    og_image: p.seo.ogImage,
  };

  const propertyId = dryRun ? "dry-run" : check(await db!.from("properties").insert(row).select("id").single(), `insert ${slug}`).id;
  const flat: string[] = []; // photo ids in gallery order (for the mosaic indices)
  const byRoom = new Map<string, string[]>();
  let coverPhotoId: string | null = null;

  for (const [ri, room] of p.rooms.entries()) {
    const roomId = dryRun
      ? `room-${ri}`
      : check(await db!.from("rooms").insert({ property_id: propertyId, slug: room.slug, label: room.label, position: ri }).select("id").single(), `room ${room.slug}`).id;
    const ids: string[] = [];

    for (const [pi, ph] of room.photos.entries()) {
      const { buf, width, height } = await readPhoto(ph.src);
      const storagePath = `${propertyId}/${roomId}/${path.basename(ph.src)}`;
      let id = `${roomId}-${pi}`;
      if (!dryRun) {
        await upload(storagePath, buf);
        id = check(
          await db!
            .from("photos")
            .insert({ property_id: propertyId, room_id: roomId, kind: "gallery", storage_path: storagePath, width, height, alt: ph.alt, caption: ph.caption, position: pi })
            .select("id")
            .single(),
          `photo ${storagePath}`,
        ).id;
      }
      ids.push(id);
      flat.push(id);
      if (ph.src === p.imageLarge || ph.thumb === p.image) coverPhotoId ??= id;
      photoTotal++;
    }
    byRoom.set(room.slug, ids);

    if (room.asIs) {
      const { buf, width, height } = await readPhoto(room.asIs.src);
      const storagePath = `${propertyId}/${roomId}/${path.basename(room.asIs.src)}`;
      if (!dryRun) {
        await upload(storagePath, buf);
        maybe(
          await db!.from("photos").insert({
            property_id: propertyId,
            room_id: roomId,
            kind: "as-is",
            storage_path: storagePath,
            width,
            height,
            alt: room.asIs.alt,
            caption: room.asIs.caption,
            position: 0,
          }),
          `as-is ${storagePath}`,
        );
      }
      photoTotal++;
    }

    if (!dryRun && room.cover && ids[room.cover]) {
      maybe(await db!.from("rooms").update({ cover_photo_id: ids[room.cover] }).eq("id", roomId), `cover ${room.slug}`);
    }
    process.stdout.write(`  ${room.label}: ${room.photos.length} photos${room.asIs ? " + as-is" : ""}\n`);
  }

  const pick = (list: { room: string; photo: number }[]) => list.flatMap(({ room, photo }) => byRoom.get(room)?.[photo] ?? []);
  const picks = {
    mosaic: p.mosaic.flatMap((i) => flat[i] ?? []),
    compare: pick(p.compare),
    fact_sheet: pick(p.factSheetStrip),
    cover_photo_id: coverPhotoId,
  };
  if (!dryRun) maybe(await db!.from("properties").update(picks).eq("id", propertyId), "photo picks");
  console.log(
    `• ${slug}: ${p.rooms.length} rooms; mosaic ${picks.mosaic.length}, Today & Tomorrow ${picks.compare.length}, fact sheet ${picks.fact_sheet.length}, card photo ${coverPhotoId ? "set" : "auto"}`,
  );
}

console.log(`\n${dryRun ? "Dry run OK" : "Done"}: ${PROPERTIES.length} listings, ${photoTotal} photos${dryRun ? " checked" : " uploaded"}.`);
