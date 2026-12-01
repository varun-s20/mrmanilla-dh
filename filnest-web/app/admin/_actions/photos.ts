"use server";

import { refresh, updateTag } from "next/cache";
import { slugify } from "@/lib/admin/format";
import { removeFiles } from "@/lib/admin/storage";
import { adminAction, type ActionResult, type AdminDb } from "@/lib/auth";
import type { PhotoKind, PropertyUpdate } from "@/lib/db/types";
import { PROPERTIES_TAG } from "@/lib/properties";
import { PHOTO_BUCKET } from "@/lib/supabase/config";

/* Rooms and photos for one listing (the Photos tab).
   Uploads go straight from the browser to Supabase Storage with one-time signed URLs, so large
   photos never pass through our server (Vercel caps request bodies at 4.5 MB). The browser
   shrinks each photo to at most 2400 px first. */

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
const isKind = (v: unknown): v is PhotoKind => v === "gallery" || v === "as-is";
const GONE = "That item no longer exists. Reload the page.";

const pickPatch = (list: PickList, ids: string[]): PropertyUpdate =>
  list === "mosaic" ? { mosaic: ids } : list === "compare" ? { compare: ids } : { fact_sheet: ids };

export type PickList = "mosaic" | "compare" | "fact_sheet";
const PICK_LIMITS: Record<PickList, { max: number; name: string }> = {
  mosaic: { max: 5, name: "The photo mosaic at the top of the listing" },
  compare: { max: 6, name: "Today & Tomorrow" },
  fact_sheet: { max: 4, name: "The fact sheet strip" },
};

function published() {
  updateTag(PROPERTIES_TAG);
  refresh();
}

async function roomOf(db: AdminDb, roomId: string) {
  const { data, error } = await db.from("rooms").select("id, property_id, label, slug, position, cover_photo_id").eq("id", roomId).maybeSingle();
  if (error) throw error;
  return data;
}

async function photoOf(db: AdminDb, photoId: string) {
  const { data, error } = await db.from("photos").select("*").eq("id", photoId).maybeSingle();
  if (error) throw error;
  return data;
}

/** Renumbers positions 0..n-1 in the given order. */
async function renumber(db: AdminDb, table: "photos" | "rooms", ids: string[]) {
  const results = await Promise.all(ids.map((id, position) => db.from(table).update({ position }).eq("id", id)));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
}

// ---------------------------------------------------------------------------------------------
// Uploads
// ---------------------------------------------------------------------------------------------

export type UploadTicket = { path: string; token: string };

/** Step 1: one signed upload URL per file. Paths are chosen here, not by the browser. */
export async function prepareUploads(roomId: string, kind: PhotoKind, count: number): Promise<ActionResult<UploadTicket[]>> {
  return adminAction(async ({ db }) => {
    if (!isUuid(roomId) || !isKind(kind) || !Number.isInteger(count) || count < 1 || count > 40) return { ok: false, error: GONE };
    const room = await roomOf(db, roomId);
    if (!room) return { ok: false, error: GONE };

    const tickets: UploadTicket[] = [];
    for (let i = 0; i < (kind === "as-is" ? 1 : count); i++) {
      const path = `${room.property_id}/${room.id}/${crypto.randomUUID()}.jpg`;
      const { data, error } = await db.storage.from(PHOTO_BUCKET).createSignedUploadUrl(path);
      if (error) throw error;
      tickets.push({ path: data.path, token: data.token });
    }
    return { ok: true, data: tickets };
  });
}

/** Step 2: after the files are uploaded, add them to the room (as-is replaces the old one). */
export async function addPhotos(
  roomId: string,
  kind: PhotoKind,
  items: { path: string; width: number; height: number }[],
): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(roomId) || !isKind(kind) || !Array.isArray(items) || !items.length || items.length > 40) return { ok: false, error: GONE };
    const room = await roomOf(db, roomId);
    if (!room) return { ok: false, error: GONE };

    const prefix = `${room.property_id}/${room.id}/`;
    const valid = items.every(
      (it) =>
        typeof it.path === "string" &&
        it.path.startsWith(prefix) &&
        /^[0-9a-f-]{36}\.jpg$/i.test(it.path.slice(prefix.length)) &&
        Number.isInteger(it.width) &&
        Number.isInteger(it.height) &&
        it.width > 0 &&
        it.height > 0,
    );
    if (!valid) return { ok: false, error: "Those uploads couldn't be matched to this room." };

    if (kind === "as-is") {
      const { data: old } = await db.from("photos").select("id, storage_path").eq("room_id", roomId).eq("kind", "as-is");
      if (old?.length) {
        const { error } = await db.from("photos").delete().in("id", old.map((o) => o.id));
        if (error) throw error;
        await removeFiles(db, old.map((o) => o.storage_path));
      }
    }

    const { data: last } = await db
      .from("photos")
      .select("position")
      .eq("room_id", roomId)
      .eq("kind", kind)
      .order("position", { ascending: false })
      .limit(1);
    const start = (last?.[0]?.position ?? -1) + 1;
    const { error } = await db.from("photos").insert(
      items.slice(0, kind === "as-is" ? 1 : items.length).map((it, i) => ({
        property_id: room.property_id,
        room_id: room.id,
        kind,
        storage_path: it.path,
        width: it.width,
        height: it.height,
        position: start + i,
      })),
    );
    if (error) {
      await removeFiles(db, items.map((it) => it.path));
      throw error;
    }
    published();
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------------------------

export async function updatePhotoText(photoId: string, alt: string, caption: string): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(photoId)) return { ok: false, error: GONE };
    const { error } = await db
      .from("photos")
      .update({ alt: String(alt ?? "").trim().slice(0, 300), caption: String(caption ?? "").trim().slice(0, 300) })
      .eq("id", photoId);
    if (error) throw error;
    published();
    return { ok: true };
  });
}

export async function movePhoto(photoId: string, direction: -1 | 1): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(photoId) || (direction !== -1 && direction !== 1)) return { ok: false, error: GONE };
    const photo = await photoOf(db, photoId);
    if (!photo) return { ok: false, error: GONE };
    const { data: siblings, error } = await db
      .from("photos")
      .select("id")
      .eq("room_id", photo.room_id)
      .eq("kind", photo.kind)
      .order("position")
      .order("created_at");
    if (error) throw error;
    const ids = siblings.map((s) => s.id);
    const i = ids.indexOf(photoId);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await renumber(db, "photos", ids);
    published();
    return { ok: true };
  });
}

export async function deletePhoto(photoId: string): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(photoId)) return { ok: false, error: GONE };
    const photo = await photoOf(db, photoId);
    if (!photo) return { ok: true };
    // The database trigger removes it from the mosaic / Today & Tomorrow / fact sheet picks;
    // covers pointing at it are cleared by the foreign keys.
    const { error } = await db.from("photos").delete().eq("id", photoId);
    if (error) throw error;
    await removeFiles(db, [photo.storage_path]);
    published();
    return { ok: true };
  });
}

/** Room cover (homepage room tiles) or listing card / share image. */
export async function setCover(target: "room" | "listing", photoId: string): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(photoId)) return { ok: false, error: GONE };
    const photo = await photoOf(db, photoId);
    if (!photo || photo.kind !== "gallery") return { ok: false, error: GONE };
    const { error } =
      target === "room"
        ? await db.from("rooms").update({ cover_photo_id: photo.id }).eq("id", photo.room_id)
        : await db.from("properties").update({ cover_photo_id: photo.id }).eq("id", photo.property_id);
    if (error) throw error;
    published();
    return { ok: true };
  });
}

/** Adds the photo to (or removes it from) one of the curated photo lists. */
export async function togglePick(list: PickList, photoId: string): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!(list in PICK_LIMITS) || !isUuid(photoId)) return { ok: false, error: GONE };
    const photo = await photoOf(db, photoId);
    if (!photo || photo.kind !== "gallery") return { ok: false, error: GONE };
    const { data: prop, error: readError } = await db.from("properties").select("mosaic, compare, fact_sheet").eq("id", photo.property_id).single();
    if (readError) throw readError;

    const current = prop[list];
    let next: string[];
    if (current.includes(photoId)) {
      next = current.filter((id) => id !== photoId);
    } else {
      const { max, name } = PICK_LIMITS[list];
      if (current.length >= max) return { ok: false, error: `${name} holds ${max} photos. Remove one first.` };
      if (list === "compare") {
        const { count } = await db.from("photos").select("id", { count: "exact", head: true }).eq("room_id", photo.room_id).eq("kind", "as-is");
        if (!count) return { ok: false, error: "Today & Tomorrow needs an \"as it is today\" photo of this room. Add one first." };
        // One pair per room.
        const { data: sameRoom } = await db.from("photos").select("id").eq("room_id", photo.room_id).in("id", current.length ? current : [photoId]);
        const others = new Set((sameRoom ?? []).map((p) => p.id));
        next = [...current.filter((id) => !others.has(id)), photoId];
      } else {
        next = [...current, photoId];
      }
    }
    const { error } = await db.from("properties").update(pickPatch(list, next)).eq("id", photo.property_id);
    if (error) throw error;
    published();
    return { ok: true };
  });
}

/** Moves a pick earlier or later in its list (e.g. to choose the large first mosaic photo). */
export async function movePick(list: PickList, propertyId: string, photoId: string, direction: -1 | 1): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!(list in PICK_LIMITS) || !isUuid(propertyId) || !isUuid(photoId)) return { ok: false, error: GONE };
    const { data: prop, error: readError } = await db.from("properties").select("mosaic, compare, fact_sheet").eq("id", propertyId).single();
    if (readError) throw readError;
    const ids = [...prop[list]];
    const i = ids.indexOf(photoId);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const { error } = await db.from("properties").update(pickPatch(list, ids)).eq("id", propertyId);
    if (error) throw error;
    published();
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------------------------

export async function createRoom(propertyId: string, label: string): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    const name = String(label ?? "").trim().slice(0, 60);
    if (!isUuid(propertyId)) return { ok: false, error: GONE };
    if (!name) return { ok: false, error: "Name the room, e.g. Kitchen." };
    const { data: rooms, error: readError } = await db.from("rooms").select("slug, position").eq("property_id", propertyId);
    if (readError) throw readError;
    const base = slugify(name) || "room";
    const used = new Set(rooms.map((r) => r.slug));
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    const position = rooms.reduce((m, r) => Math.max(m, r.position), -1) + 1;
    const { error } = await db.from("rooms").insert({ property_id: propertyId, label: name, slug, position });
    if (error) throw error;
    published();
    return { ok: true };
  });
}

export async function renameRoom(roomId: string, label: string): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    const name = String(label ?? "").trim().slice(0, 60);
    if (!isUuid(roomId)) return { ok: false, error: GONE };
    if (!name) return { ok: false, error: "The room needs a name." };
    // The room's web anchor (#room-kitchen) stays the same so shared links keep working.
    const { error } = await db.from("rooms").update({ label: name }).eq("id", roomId);
    if (error) throw error;
    published();
    return { ok: true };
  });
}

export async function moveRoom(roomId: string, direction: -1 | 1): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(roomId) || (direction !== -1 && direction !== 1)) return { ok: false, error: GONE };
    const room = await roomOf(db, roomId);
    if (!room) return { ok: false, error: GONE };
    const { data: rooms, error } = await db.from("rooms").select("id").eq("property_id", room.property_id).order("position").order("created_at");
    if (error) throw error;
    const ids = rooms.map((r) => r.id);
    const i = ids.indexOf(roomId);
    const j = i + direction;
    if (j < 0 || j >= ids.length) return { ok: true };
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await renumber(db, "rooms", ids);
    published();
    return { ok: true };
  });
}

export async function deleteRoom(roomId: string): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(roomId)) return { ok: false, error: GONE };
    const { data: photos, error: readError } = await db.from("photos").select("storage_path").eq("room_id", roomId);
    if (readError) throw readError;
    const { error } = await db.from("rooms").delete().eq("id", roomId);
    if (error) throw error;
    await removeFiles(db, photos.map((p) => p.storage_path));
    published();
    return { ok: true };
  });
}
