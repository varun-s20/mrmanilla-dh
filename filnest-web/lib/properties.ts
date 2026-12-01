/* Data access for listings. Pages only call these functions.

   Listings come from Supabase. The result is cached and tagged "properties": every admin edit
   calls updateTag("properties"), so changes show on the next page load. Edits made directly in
   the Supabase table editor show within the hour (cacheLife "hours"), or straight away after
   "Refresh the live site" in /admin.

   Without Supabase settings (local work before setup, CI) the bundled seed data is served
   read-only. A production deployment on Vercel refuses to run without the database, so a
   missing setting can't silently publish stale prices. */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { PROPERTIES as SEED } from "@/data/properties";
import { assembleProperties } from "./db/assemble";
import { fetchAll } from "./db/fetch-all";
import { isSupabaseConfigured } from "./supabase/config";
import { createPublicClient } from "./supabase/public";
import type { Listing, Property } from "./types";

export const PROPERTIES_TAG = "properties";

export async function getProperties(): Promise<Property[]> {
  "use cache";
  cacheTag(PROPERTIES_TAG);
  cacheLife("hours");

  if (!isSupabaseConfigured) {
    if (process.env.VERCEL_ENV === "production") {
      throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
    }
    console.warn("[properties] Supabase is not configured; serving the bundled seed data (read-only).");
    return SEED;
  }

  const db = createPublicClient();
  // Three small queries instead of one nested select: row level security already limits them to
  // published listings, and the data set is small (a handful of listings, a few hundred photos).
  try {
    const [props, rooms, photos] = await Promise.all([
      fetchAll((from, to) => db.from("properties").select("*").order("id").range(from, to)),
      fetchAll((from, to) => db.from("rooms").select("*").order("id").range(from, to)),
      fetchAll((from, to) => db.from("photos").select("*").order("id").range(from, to)),
    ]);
    return assembleProperties(props, rooms, photos);
  } catch (err) {
    throw new Error(`Could not load listings: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export const isListing = (p: Property): p is Listing => p.status !== "coming-soon";

export async function getListings(): Promise<Listing[]> {
  return (await getProperties()).filter(isListing);
}

export async function getListing(slug: string): Promise<Listing | undefined> {
  return (await getListings()).find((p) => p.slug === slug);
}

/** The listing shown on the homepage and linked from the main menu. */
export async function getFeatured(): Promise<Listing> {
  const listings = await getListings();
  const featured = listings.find((p) => p.featured) ?? listings.find((p) => p.status === "for-sale") ?? listings[0];
  if (!featured) throw new Error("No published listings: publish at least one property in /admin.");
  return featured;
}
