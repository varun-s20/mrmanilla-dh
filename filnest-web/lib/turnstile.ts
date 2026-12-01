import "server-only";

/* Cloudflare Turnstile (invisible spam check) on the server.
   https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ */

const SECRET = process.env.TURNSTILE_SECRET_KEY ?? "";
// Without the site key the widget never renders, so there would never be a token to check.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
export type TurnstileResult = "ok" | "failed" | "skipped";

/** `action` must match the action the widget was rendered with (components/Turnstile.tsx). */
export async function verifyTurnstile(token: string, ip: string | null, action = "lead"): Promise<TurnstileResult> {
  if (!SECRET || !SITE_KEY) {
    if (process.env.VERCEL_ENV === "production") {
      console.warn("[turnstile] Set both NEXT_PUBLIC_TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY; spam check skipped.");
    }
    return "skipped";
  }
  if (!token || token.length > 2048) return "failed";

  const body = new URLSearchParams({ secret: SECRET, response: token, idempotency_key: crypto.randomUUID() });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const data = (await res.json()) as { success?: boolean; action?: string; "error-codes"?: string[] };
    if (!data.success) {
      console.info("[turnstile] rejected:", data["error-codes"]?.join(", "));
      return "failed";
    }
    // Cloudflare's test keys report action "test"; real keys echo the action the widget sent.
    if (data.action && data.action !== action && data.action !== "test") return "failed";
    return "ok";
  } catch (err) {
    // Cloudflare unreachable: let the lead through (the honeypot and rate limit still apply)
    // rather than lose a buyer because of someone else's outage.
    console.error("[turnstile] verification unavailable:", err);
    return "skipped";
  }
}
