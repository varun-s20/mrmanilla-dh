import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

/* Runs before every /admin and /auth request:
   1. refreshes the Supabase session cookie (Server Components can't write cookies), and
   2. sends anyone who isn't a signed-in admin to the login page.
   This is the fast first check. Every admin page and Server Action checks again on the server
   (lib/auth.ts), and the database enforces the same rule with row level security. */

const OPEN_PATHS = new Set(["/admin/login", "/admin/forgot"]);

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isOpen = OPEN_PATHS.has(pathname) || pathname.startsWith("/auth/");

  let response = NextResponse.next({ request });
  const finish = (res: NextResponse) => {
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  };

  if (!isSupabaseConfigured) {
    return finish(isOpen ? response : NextResponse.redirect(new URL("/admin/login", request.url)));
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Verifies the token (and refreshes it if it's about to expire). Must run before responding.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const isAdmin = claims?.app_metadata?.role === "admin";

  const redirectTo = (path: string, params: Record<string, string> = {}) => {
    const url = new URL(path, request.url);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const res = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) res.cookies.set(c);
    return finish(res);
  };

  if (!isOpen && !isAdmin) {
    return claims ? redirectTo("/admin/login", { error: "not-admin" }) : redirectTo("/admin/login", { next: pathname + search });
  }
  if (pathname === "/admin/login" && isAdmin) return redirectTo("/admin");

  return finish(response);
}

export const config = {
  matcher: ["/admin/:path*", "/auth/:path*"],
};
