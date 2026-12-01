import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/* Landing page for links in Supabase auth emails (password reset, invites).
   Supports both link styles:
   - token_hash + type: the template in README ("{{ .SiteURL }}/auth/confirm?token_hash=…"),
     which works even if the email is opened on another device;
   - code: Supabase's default template, which must be opened in the browser that asked for it. */

const safeNext = (next: string | null) => (next && /^\/admin(\/[\w\-/]*)?$/.test(next) ? next : "/admin");

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  let ok = false;
  if (isSupabaseConfigured && (tokenHash || code)) {
    try {
      const db = await createSupabaseServerClient();
      const { error } =
        tokenHash && type ? await db.auth.verifyOtp({ token_hash: tokenHash, type }) : await db.auth.exchangeCodeForSession(code ?? "");
      ok = !error;
    } catch (err) {
      console.error("[auth] confirm link:", err);
    }
  }

  const target = ok ? (type === "recovery" || type === "invite" ? "/admin/reset" : next) : "/admin/login?error=link";
  return NextResponse.redirect(new URL(target, request.url));
}
