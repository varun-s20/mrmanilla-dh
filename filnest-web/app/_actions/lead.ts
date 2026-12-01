"use server";

import { createHmac } from "node:crypto";
import { after } from "next/server";
import { headers } from "next/headers";
import { sendLeadEmails } from "@/lib/email/send";
import { LEAD_KIND_LABEL } from "@/lib/leads/options";
import { leadSchema, type LeadInput } from "@/lib/leads/validate";
import { getListing } from "@/lib/properties";
import { site } from "@/lib/site";
import { createServiceClient, isServiceConfigured } from "@/lib/supabase/service";
import { verifyTurnstile } from "@/lib/turnstile";

/* Saves a viewing request, enquiry or contact message, then emails the agent.

   Order of checks: honeypot and fill time (silent: bots are told it worked), field validation,
   Cloudflare Turnstile, per-IP rate limit, then save. The email goes out after the response
   (after()), so the visitor isn't kept waiting; a failed email is flagged on the lead in /admin. */

export type LeadResult =
  | { ok: true; whatsappText: string }
  | { ok: false; error: string; fields?: string[] };

const MIN_FILL_MS = 2500;
const LIMITS = [
  { windowMs: 10 * 60_000, max: 4 },
  { windowMs: 24 * 60 * 60_000, max: 12 },
];

const GENERIC_ERROR = "We couldn't send your request just now. Please try again in a moment.";

function clientIp(h: Headers): string | null {
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || null;
}

function hashIp(ip: string): string {
  const salt = process.env.LEAD_HASH_SALT || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "filnest";
  return createHmac("sha256", salt).update(ip).digest("hex").slice(0, 32);
}

/** The page the form was sent from, without query string or hash. Only http(s) URLs are kept. */
function pageUrl(page: string | undefined): string | null {
  try {
    const u = new URL(page ?? "");
    return u.protocol === "https:" || u.protocol === "http:" ? `${u.origin}${u.pathname}` : null;
  } catch {
    return null;
  }
}

/** The WhatsApp message offered after a successful submission ("prefer WhatsApp?"). */
function whatsappText(v: LeadInput, label: string): string {
  const kind = LEAD_KIND_LABEL[v.variant].toLowerCase();
  return [
    `Hi, I just sent a ${kind}${label ? ` for the ${label}` : ""} on ${site.domain}.`,
    `Name: ${v.name}`,
    `Mobile: ${v.phone}`,
    v.date ? `Preferred date: ${v.date}${v.time ? `, ${v.time}` : ""}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function submitLead(formData: FormData): Promise<LeadResult> {
  // 1. Bot traps. Pretend it worked so the bot moves on.
  const honeypot = String(formData.get("website") ?? "");
  const elapsed = Number(formData.get("elapsed") ?? 0);
  if (honeypot || !Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) return { ok: true, whatsappText: "" };

  // 2. Validate every field again on the server.
  const raw = Object.fromEntries(
    ["variant", "property", "page", "name", "phone", "email", "buyer", "date", "time", "message", "consent"].map((k) => [
      k,
      typeof formData.get(k) === "string" ? (formData.get(k) as string) : undefined,
    ]),
  );
  const parsed = leadSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0])))];
    return { ok: false, error: "Please check the highlighted fields.", fields };
  }
  const v = parsed.data;

  const h = await headers();
  const ip = clientIp(h);

  // 3. Cloudflare Turnstile.
  const turnstile = await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? ""), ip);
  if (turnstile === "failed") {
    return { ok: false, error: "The security check didn't go through. Please wait a moment and try again." };
  }

  if (!isServiceConfigured) {
    console.error("[lead] SUPABASE_SECRET_KEY is not set; lead not saved.");
    return { ok: false, error: GENERIC_ERROR };
  }
  const db = createServiceClient();

  // 4. Rate limit per (hashed) IP address.
  const ipHash = ip ? hashIp(ip) : null;
  if (ipHash) {
    const since = new Date(Date.now() - LIMITS[1].windowMs).toISOString();
    const { data: recent, error } = await db
      .from("leads")
      .select("created_at")
      .eq("ip_hash", ipHash)
      .gte("created_at", since)
      .limit(50);
    if (!error) {
      const now = Date.now();
      const over = LIMITS.some(({ windowMs, max }) => recent.filter((r) => now - Date.parse(r.created_at) < windowMs).length >= max);
      if (over) return { ok: false, error: "You've sent several requests in a short time, so this one wasn't sent." };
    }
  }

  // 5. Link the lead to its listing (only viewings and enquiries are about a listing).
  const listing = v.variant !== "contact" && v.property ? await getListing(v.property) : undefined;
  const label = listing ? [listing.shortTitle, listing.area].filter(Boolean).join(", ").slice(0, 200) : "";
  const isUuid = listing && /^[0-9a-f-]{36}$/i.test(listing.id);

  const { data: lead, error } = await db
    .from("leads")
    .insert({
      kind: v.variant,
      property_id: isUuid ? listing.id : null,
      property_label: label,
      name: v.name,
      phone: v.phone,
      email: v.email,
      buyer_type: v.buyer,
      preferred_date: v.variant === "viewing" && v.date ? v.date : null,
      preferred_time: v.variant === "viewing" && v.time ? v.time : null,
      message: v.message,
      page_url: pageUrl(v.page),
      ip_hash: ipHash,
      user_agent: h.get("user-agent")?.slice(0, 400) ?? null,
    })
    .select("*")
    .single();

  if (error || !lead) {
    console.error("[lead] insert failed:", error?.message);
    return { ok: false, error: GENERIC_ERROR };
  }

  // 6. Email after the response is sent.
  after(async () => {
    try {
      // The visitor's copy only goes out after a passed spam check, so the form can't be used to
      // send mail to strangers.
      const status = await sendLeadEmails(lead, { receipt: turnstile === "ok" });
      await db.from("leads").update({ email_status: status }).eq("id", lead.id);
    } catch (err) {
      console.error("[lead] email step failed:", err);
      await db.from("leads").update({ email_status: "failed" }).eq("id", lead.id);
    }
  });

  return { ok: true, whatsappText: whatsappText(v, label) };
}
