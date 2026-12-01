import "server-only";
import type { AdminDb } from "@/lib/auth";
import { PHOTO_BUCKET } from "@/lib/supabase/config";

/** Deletes stored photo files (paths inside the bucket). Site paths ("/images/…") are skipped. */
export async function removeFiles(db: AdminDb, paths: string[]): Promise<void> {
  const stored = paths.filter((p) => p && !p.startsWith("/") && !/^https?:/.test(p));
  for (let i = 0; i < stored.length; i += 100) {
    const { error } = await db.storage.from(PHOTO_BUCKET).remove(stored.slice(i, i + 100));
    if (error) console.error("[admin] photo file clean-up failed:", error.message);
  }
}
