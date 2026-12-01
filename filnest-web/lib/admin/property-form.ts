import "server-only";
import type { Json, PropertyStatus, PropertyTypeEnum, PropertyUpdate } from "@/lib/db/types";
import { NEARBY_GROUPS } from "@/lib/nearby";

/* Reads the listing editor form (app/admin/(panel)/properties/[id]/PropertyForm.tsx) into a
   database update. Field names are the column names. Lists are one item per line; stats and
   nearby places are "first part | second part" per line. */

export const STATUSES: PropertyStatus[] = ["draft", "coming-soon", "for-sale", "sold"];
export const TYPES: PropertyTypeEnum[] = ["House & Lot", "Lot", "Condominium"];

type Parsed = { ok: true; update: PropertyUpdate } | { ok: false; fields: Record<string, string> };

export function parsePropertyForm(fd: FormData): Parsed {
  const fields: Record<string, string> = {};
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const text = (k: string, max = 300) => {
    const v = get(k);
    if (v.length > max) fields[k] = `Keep this under ${max} characters.`;
    return v.slice(0, max);
  };
  const bool = (k: string) => fd.get(k) === "on";
  const lines = (k: string, maxItems = 30, maxLen = 300) =>
    get(k)
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, maxItems)
      .map((s) => s.slice(0, maxLen));
  const pairs = (k: string, maxItems = 20) =>
    lines(k, maxItems).map((l) => {
      const [a, ...rest] = l.split("|");
      return [a.trim(), rest.join("|").trim()] as const;
    });
  /** Whole pesos; commas, spaces and "₱" are ignored. Blank = not set. */
  const money = (k: string) => {
    const v = get(k).replace(/[₱,\s]/g, "");
    if (!v) return null;
    if (!/^\d{1,13}$/.test(v) || Number(v) <= 0) {
      fields[k] = "Enter an amount in pesos, e.g. 165,700,000.";
      return null;
    }
    return Number(v);
  };
  const num = (k: string, { int = false, min = 0, max = 1_000_000 } = {}) => {
    const v = get(k).replace(/,/g, "");
    if (!v) return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) {
      fields[k] = int ? "Enter a whole number." : "Enter a number.";
      return null;
    }
    return n;
  };

  const shortTitle = text("short_title", 120);
  if (!shortTitle) fields.short_title = "Give the listing a short title.";
  const slug = get("slug").toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 100) {
    fields.slug = "Use lowercase letters, numbers and single hyphens, e.g. bel-air-ii-makati-house-and-lot.";
  }
  const status = get("status") as PropertyStatus;
  if (!STATUSES.includes(status)) fields.status = "Choose a status.";
  const type = get("type") as PropertyTypeEnum;
  if (!TYPES.includes(type)) fields.type = "Choose a property type.";

  const stats: Json = pairs("stats", 8)
    .filter(([value, label]) => value && label)
    .map(([value, label]) => ({ value: value.slice(0, 40), label: label.slice(0, 60) }));
  if (pairs("stats", 8).some(([value, label]) => !value || !label)) fields.stats = 'Write each stat as "value | label", e.g. "502 sqm | Lot area".';

  const nearby: Json = NEARBY_GROUPS.flatMap((g) => {
    const items = pairs(`nearby_${g.key}`).map(([name, note]) => ({ name: name.slice(0, 120), note: note.slice(0, 80) }));
    return items.length ? [{ key: g.key, label: g.label, icon: g.icon, items }] : [];
  });

  const update: PropertyUpdate = {
    short_title: shortTitle,
    title: text("title", 160),
    slug,
    status,
    type,
    featured: bool("featured"),
    headline: text("headline", 80),
    headline_em: text("headline_em", 80),
    address: text("address", 200),
    area: text("area", 120),
    city: text("city", 120),
    crumbs: lines("crumbs", 4, 60),

    price: money("price"),
    pitch: lines("pitch", 4, 80),
    accepts_loi: bool("accepts_loi"),
    reservation_fee: money("reservation_fee"),
    payment: text("payment", 120),
    negotiation: text("negotiation", 120),
    title_status: text("title_status", 120),
    turnover: text("turnover", 120),
    viewing_notice: text("viewing_notice", 200),

    lot_area: num("lot_area", { min: 1 }),
    floor_area: num("floor_area", { min: 1 }),
    orientation: text("orientation", 120),
    bedrooms: num("bedrooms", { int: true, max: 100 }),
    bathrooms: num("bathrooms", { int: true, max: 100 }),
    homes_count: num("homes_count", { int: true, max: 50 }) ?? 1,
    homes: text("homes", 120),
    utilities: text("utilities", 120),
    parking: num("parking", { int: true, max: 500 }) ?? 0,
    pool: bool("pool"),

    summary: text("summary", 400),
    lede: text("lede", 600),
    description: text("description", 4000),
    note: text("note", 600),
    features: lines("features", 30, 200),
    highlights: lines("highlights", 8, 200),
    location_highlights: lines("location_highlights", 8, 200),
    stats,
    nearby,
    map_query: text("map_query", 200),
    concept_gallery: bool("concept_gallery"),
    placeholder_image: text("placeholder_image", 300),

    seo_title: text("seo_title", 120),
    seo_description: text("seo_description", 320),
    og_title: text("og_title", 120),
    og_description: text("og_description", 320),
    og_image: text("og_image", 300),
  };

  return Object.keys(fields).length ? { ok: false, fields } : { ok: true, update };
}
