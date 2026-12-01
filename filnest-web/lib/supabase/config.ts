/* Supabase connection settings shared by the server and the browser. Only public values live
   here; the secret key is read in lib/supabase/service.ts, which is server-only. */

export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");

/** Publishable key (sb_publishable_…). Older projects call it the anon key. */
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

/** Storage bucket for listing photos (created by the first migration). */
export const PHOTO_BUCKET = "listing-photos";

/**
 * Public URL of a stored photo. Paths that are already URLs or site paths ("/images/…") are
 * returned unchanged, so placeholder images can live in /public.
 */
export function photoUrl(path: string): string {
  if (!path || path.startsWith("/") || /^https?:\/\//.test(path)) return path;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${encoded}`;
}
