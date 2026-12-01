"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { slugify } from "@/lib/admin/format";
import { parsePropertyForm, STATUSES, TYPES } from "@/lib/admin/property-form";
import { removeFiles } from "@/lib/admin/storage";
import { adminAction, type ActionResult, type AdminDb } from "@/lib/auth";
import type { PropertyStatus, PropertyTypeEnum, PropertyUpdate } from "@/lib/db/types";
import { PROPERTIES_TAG } from "@/lib/properties";

/* Listing edits. Each one runs as the signed-in admin (row level security applies), then
   expires the cached listing pages with updateTag so the website shows the change on the next
   visit. */

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
const NOT_FOUND = "This listing no longer exists. Reload the page.";

/** Expire every cached page that shows listings, and refresh the admin screen. */
function published() {
  updateTag(PROPERTIES_TAG);
  refresh();
}

export async function refreshSite(): Promise<ActionResult> {
  return adminAction(async () => {
    updateTag(PROPERTIES_TAG);
    return { ok: true };
  });
}

export async function createProperty(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  let createdId = "";
  const result = await adminAction(async ({ db }): Promise<ActionResult> => {
    const shortTitle = String(formData.get("short_title") ?? "").trim().slice(0, 120);
    const area = String(formData.get("area") ?? "").trim().slice(0, 120);
    const type = String(formData.get("type") ?? "") as PropertyTypeEnum;
    if (!shortTitle) return { ok: false, error: "Give the listing a short title.", fields: { short_title: "Required." } };
    if (!TYPES.includes(type)) return { ok: false, error: "Choose a property type.", fields: { type: "Required." } };

    // A readable, unique web address from the title and area.
    const base = slugify(`${shortTitle} ${area}`) || "listing";
    const { data: taken, error: takenError } = await db.from("properties").select("slug").like("slug", `${base}%`);
    if (takenError) throw takenError;
    const used = new Set(taken.map((t) => t.slug));
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;

    const { data: last } = await db.from("properties").select("position").order("position", { ascending: false }).limit(1);
    const { data, error } = await db
      .from("properties")
      .insert({ slug, short_title: shortTitle, title: shortTitle, type, area, status: "draft", position: (last?.[0]?.position ?? 0) + 1 })
      .select("id")
      .single();
    if (error) throw error;
    createdId = data.id;
    return { ok: true };
  });
  if (result.ok && createdId) redirect(`/admin/properties/${createdId}?created=1`);
  return result;
}

async function publishCheck(
  db: AdminDb,
  id: string,
  status: PropertyStatus,
): Promise<string | null> {
  if (status !== "for-sale" && status !== "sold") return null;
  const { count, error } = await db.from("photos").select("id", { count: "exact", head: true }).eq("property_id", id).eq("kind", "gallery");
  if (error) throw error;
  return count ? null : "Add at least one photo on the Photos tab before publishing this listing.";
}

const isLive = (s: PropertyStatus | undefined) => s === "for-sale" || s === "sold";
const LAST_LIVE =
  "This is the only published listing, and the website is built around it (homepage, menus, contact page). Publish another listing first, or mark this one as Sold instead.";

/** Refuses to take down the last published (for-sale or sold) listing. */
async function lastLiveCheck(db: AdminDb, id: string, from: PropertyStatus, to: PropertyStatus | null): Promise<string | null> {
  if (!isLive(from) || (to && isLive(to))) return null;
  const { count, error } = await db.from("properties").select("id", { count: "exact", head: true }).in("status", ["for-sale", "sold"]).neq("id", id);
  if (error) throw error;
  return count ? null : LAST_LIVE;
}

export async function saveProperty(id: string, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
    const parsed = parsePropertyForm(formData);
    if (!parsed.ok) return { ok: false, error: "Please fix the highlighted fields.", fields: parsed.fields };
    const update: PropertyUpdate = parsed.update;

    const { data: current, error: readError } = await db.from("properties").select("status").eq("id", id).maybeSingle();
    if (readError) throw readError;
    if (!current) return { ok: false, error: NOT_FOUND };

    const blocked = await publishCheck(db, id, update.status!);
    if (blocked) return { ok: false, error: blocked, fields: { status: "Needs photos first." } };
    const last = await lastLiveCheck(db, id, current.status, update.status!);
    if (last) return { ok: false, error: last, fields: { status: "Can't unpublish the only listing." } };

    if (update.status === "sold") {
      if (current.status !== "sold") update.sold_at = new Date().toISOString();
    } else {
      update.sold_at = null;
    }
    // Only one listing can be featured on the homepage.
    if (update.featured) {
      const { error } = await db.from("properties").update({ featured: false }).eq("featured", true).neq("id", id);
      if (error) throw error;
    }

    const { error } = await db.from("properties").update(update).eq("id", id);
    if (error) {
      if (error.code === "23505") return { ok: false, error: "Another listing already uses this web address.", fields: { slug: "Already in use." } };
      throw error;
    }
    published();
    return { ok: true, message: "Saved. The website now shows this version." };
  });
}

/** Quick status change from the listings table ("Mark as sold", "Publish"). */
export async function setPropertyStatus(id: string, status: PropertyStatus): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(id) || !STATUSES.includes(status)) return { ok: false, error: NOT_FOUND };
    const blocked = await publishCheck(db, id, status);
    if (blocked) return { ok: false, error: blocked };
    const { data: current } = await db.from("properties").select("status").eq("id", id).maybeSingle();
    if (!current) return { ok: false, error: NOT_FOUND };
    const last = await lastLiveCheck(db, id, current.status, status);
    if (last) return { ok: false, error: last };
    const soldAt = status === "sold" ? (current.status === "sold" ? undefined : new Date().toISOString()) : null;
    const { error } = await db
      .from("properties")
      .update({ status, ...(soldAt !== undefined ? { sold_at: soldAt } : {}) })
      .eq("id", id);
    if (error) throw error;
    published();
    return { ok: true };
  });
}

export async function deleteProperty(id: string): Promise<ActionResult> {
  const result = await adminAction(async ({ db }) => {
    if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
    const { data: current } = await db.from("properties").select("status").eq("id", id).maybeSingle();
    if (!current) return { ok: false, error: NOT_FOUND };
    const last = await lastLiveCheck(db, id, current.status, null);
    if (last) return { ok: false, error: last };
    const { data: photos, error: readError } = await db.from("photos").select("storage_path").eq("property_id", id);
    if (readError) throw readError;

    // Database first (rooms and photos go with it), then the files. If the file clean-up fails,
    // the cost is a few unused files, never a page with broken images.
    const { error } = await db.from("properties").delete().eq("id", id);
    if (error) throw error;
    await removeFiles(db, photos.map((p) => p.storage_path));
    // Public pages, and the browser's cached copy of the admin list.
    published();
    return { ok: true };
  });
  if (result.ok) redirect("/admin/properties?deleted=1");
  return result;
}
