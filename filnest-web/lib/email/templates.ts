import "server-only";
import type { LeadRow } from "@/lib/db/types";
import { LEAD_KIND_LABEL } from "@/lib/leads/options";
import { links } from "@/lib/links";
import { firstName, site } from "@/lib/site";

/* Plain HTML emails with inline styles (what email clients reliably support), plus a text
   version of each. Everything the visitor typed is escaped. */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Philippine mobile in international digits for wa.me links: "0917 123 4567" -> "639171234567". */
export function waDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("09")) return `63${d.slice(1)}`;
  if (d.length === 10 && d.startsWith("9")) return `63${d}`;
  return d;
}

export const formatViewingDate = (iso: string) =>
  new Date(`${iso}T00:00:00+08:00`).toLocaleDateString("en-PH", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Manila",
  });

const C = { ink: "#0e1522", gold: "#b8955a", ivory: "#f8f5ef", line: "#ddd3c2", muted: "#6d6f76", text: "#1c2029" };

function layout(preheader: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(site.brand)}</title></head>
<body style="margin:0;padding:0;background:${C.ivory};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ivory};padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${C.line};border-radius:6px;font-family:Arial,Helvetica,sans-serif;color:${C.text};">
<tr><td style="background:${C.ink};padding:18px 28px;border-radius:6px 6px 0 0;">
<span style="font-family:Georgia,'Times New Roman',serif;font-size:22px;color:#ffffff;">${esc(site.brand)}</span>
<span style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.gold};padding-left:10px;">${esc(site.domain)}</span>
</td></tr>
<tr><td style="padding:28px;">${body}</td></tr>
</table>
</td></tr></table></body></html>`;
}

const row = (label: string, valueHtml: string) =>
  `<tr><td style="padding:9px 0;border-bottom:1px solid ${C.line};font-size:13px;color:${C.muted};width:38%;vertical-align:top;">${esc(label)}</td>
<td style="padding:9px 0;border-bottom:1px solid ${C.line};font-size:14px;font-weight:bold;vertical-align:top;">${valueHtml}</td></tr>`;

const button = (href: string, label: string, bg = C.ink) =>
  `<a href="${esc(href)}" style="display:inline-block;background:${bg};color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 20px;border-radius:3px;margin:4px 8px 4px 0;">${esc(label)}</a>`;

type Email = { subject: string; html: string; text: string };

function details(lead: LeadRow): { label: string; html: string; text: string }[] {
  const out: { label: string; html: string; text: string }[] = [];
  const add = (label: string, text: string | null | undefined, html?: string) => {
    if (text) out.push({ label, text, html: html ?? esc(text) });
  };
  add("Property", lead.property_label);
  add("Name", lead.name);
  add("Mobile", lead.phone, `<a href="tel:${esc(lead.phone.replace(/[^\d+]/g, ""))}" style="color:${C.ink};">${esc(lead.phone)}</a>`);
  add("Email", lead.email, lead.email ? `<a href="mailto:${esc(lead.email)}" style="color:${C.ink};">${esc(lead.email)}</a>` : undefined);
  add("I am a", lead.buyer_type);
  add("Preferred date", lead.preferred_date ? formatViewingDate(lead.preferred_date) : null);
  add("Preferred time", lead.preferred_time);
  add("Message", lead.message, lead.message ? `<span style="font-weight:normal;white-space:pre-wrap;">${esc(lead.message)}</span>` : undefined);
  return out;
}

/** Alert to the agent: everything needed to call back, with one-tap buttons. */
export function leadAlertEmail(lead: LeadRow): Email {
  const kind = LEAD_KIND_LABEL[lead.kind];
  const about = lead.property_label ? ` — ${lead.property_label}` : "";
  const subject = `New ${kind.toLowerCase()}: ${lead.name}${about}`;
  const rows = details(lead);
  const wa = `https://wa.me/${waDigits(lead.phone)}?text=${encodeURIComponent(`Hi ${lead.name.split(" ")[0]}, this is ${site.agent.name} from ${site.brand}. Thank you for your ${kind.toLowerCase()}.`)}`;
  const admin = `${site.url}/admin/leads/${lead.id}`;

  const html = layout(
    `${lead.name} · ${lead.phone}${about}`,
    `<p style="margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.gold};font-weight:bold;">${esc(kind)}</p>
<h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;color:${C.ink};">${esc(lead.name)}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map((r) => row(r.label, r.html)).join("")}</table>
<p style="margin:22px 0 6px;">${button(`tel:${lead.phone.replace(/[^\d+]/g, "")}`, "Call")}${button(wa, "WhatsApp", "#1f7a4a")}${button(admin, "Open in admin", C.gold)}</p>
<p style="margin:14px 0 0;font-size:12px;color:${C.muted};">${lead.email ? `Reply to this email to answer ${esc(lead.name)} directly. ` : ""}Sent from ${esc(lead.page_url ?? site.url)}</p>`,
  );

  const text = [
    `${kind}${about}`,
    "",
    ...rows.map((r) => `${r.label}: ${r.text}`),
    "",
    `WhatsApp: ${wa}`,
    `Open in admin: ${admin}`,
    `Sent from: ${lead.page_url ?? site.url}`,
  ].join("\n");

  return { subject, html, text };
}

/** Confirmation to the visitor (only when they gave an email address). Nothing the visitor typed
    is repeated, so it can't be used to send someone else a message from our domain. */
export function leadReceiptEmail(lead: LeadRow): Email {
  const about = lead.property_label ? ` for the ${lead.property_label}` : "";
  const isViewing = lead.kind === "viewing";
  const when =
    isViewing && lead.preferred_date
      ? ` on ${formatViewingDate(lead.preferred_date)}${lead.preferred_time ? `, ${lead.preferred_time}` : ""}`
      : "";
  const subject = isViewing ? `Your viewing request${about} — ${site.brand}` : `We've received your message — ${site.brand}`;
  const intro = isViewing
    ? `Thank you for requesting a private viewing${about}${when}. ${firstName} will call or message you to confirm the appointment.`
    : `Thank you for your ${lead.kind === "enquiry" ? `enquiry${about}` : "message"}. ${firstName} will get back to you shortly, usually the same day.`;

  const html = layout(
    isViewing ? "We'll confirm your viewing shortly." : "We'll get back to you shortly.",
    `<h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;color:${C.ink};">Thank you</h1>
<p style="margin:0 0 18px;font-size:15px;line-height:1.6;">${esc(intro)}</p>
<p style="margin:22px 0 6px;font-size:14px;">Need us sooner?</p>
<p style="margin:0 0 6px;">${button(links.tel, `Call ${site.agent.phoneDisplay}`)}${button(links.wa(`Hi ${firstName}, I just sent a ${LEAD_KIND_LABEL[lead.kind].toLowerCase()} on ${site.domain}.`), "WhatsApp", "#1f7a4a")}</p>
<p style="margin:18px 0 0;font-size:12px;color:${C.muted};line-height:1.5;">${esc(site.agent.name)} · ${esc(site.brand)} · ${esc(site.domain)}<br>You're receiving this because this address was entered on our website. If that wasn't you, you can ignore this email.</p>`,
  );

  const text = [
    "Thank you",
    "",
    intro,
    "",
    `Call or WhatsApp: ${site.agent.phoneDisplay}`,
    "",
    `${site.agent.name} · ${site.brand} · ${site.domain}`,
  ].join("\n");

  return { subject, html, text };
}
