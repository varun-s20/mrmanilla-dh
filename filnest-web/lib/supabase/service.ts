import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { SUPABASE_URL } from "./config";

/** Secret key (sb_secret_…). Older projects call it the service_role key. */
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const isServiceConfigured = Boolean(SUPABASE_URL && SECRET_KEY);

/**
 * Full-access client that bypasses row level security. Only for work the server does on its own
 * behalf after its own checks: saving a lead after the spam checks. Never import it into a
 * Client Component, and never use it for admin edits (those run as the signed-in admin).
 */
export function createServiceClient() {
  if (!isServiceConfigured) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient<Database>(SUPABASE_URL, SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
