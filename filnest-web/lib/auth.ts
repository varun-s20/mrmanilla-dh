import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect, unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import type { Database } from "./db/types";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseServerClient } from "./supabase/server";

/* Data access layer for the admin. Every admin page and Server Action starts with one of these,
   so authorization sits next to the data, not only in proxy.ts. The database client it returns
   acts as the signed-in admin, so row level security is a second line of defence. */

export type Admin = { id: string; email: string };
export type AdminDb = SupabaseClient<Database>;
type Db = AdminDb;

/** Admins are users with app_metadata.role = "admin" (set with scripts/create-admin.ts). */
const isAdminRole = (appMetadata: unknown) =>
  typeof appMetadata === "object" && appMetadata !== null && (appMetadata as { role?: unknown }).role === "admin";

/** For admin pages. Verifies the session token; redirects to the login page otherwise. */
export const requireAdmin = cache(async (): Promise<{ admin: Admin; db: Db }> => {
  if (!isSupabaseConfigured) redirect("/admin/login");
  // Admin pages are per request. Without this, prefetch prerenders reach getClaims(), whose
  // token-expiry check reads the clock, and Next.js logs it as an unstable value.
  await connection();
  const db = await createSupabaseServerClient();
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/admin/login");
  if (!isAdminRole(claims.app_metadata)) redirect("/admin/login?error=not-admin");
  return { admin: { id: claims.sub, email: claims.email ?? "" }, db };
});

export class NotAuthorizedError extends Error {
  constructor() {
    super("Your session has ended. Please sign in again.");
  }
}

/**
 * For Server Actions and Route Handlers. Asks the Auth server (not just the token), so an admin
 * who signed out elsewhere or was removed is refused straight away.
 */
export async function requireAdminAction(): Promise<{ admin: Admin; db: Db }> {
  if (!isSupabaseConfigured) throw new NotAuthorizedError();
  const db = await createSupabaseServerClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user || !isAdminRole(user.app_metadata)) throw new NotAuthorizedError();
  return { admin: { id: user.id, email: user.email ?? "" }, db };
}

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; fields?: Record<string, string> };

/** Runs an admin action and turns failures into a message the form can show. */
export async function adminAction<T = undefined>(
  fn: (ctx: { admin: Admin; db: Db }) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await fn(await requireAdminAction());
  } catch (err) {
    if (err instanceof NotAuthorizedError) return { ok: false, error: err.message };
    unstable_rethrow(err); // redirect() and notFound() work by throwing; let them through.
    console.error("[admin]", err);
    return { ok: false, error: "Something went wrong and the change wasn't saved. Please try again." };
  }
}
