import "server-only";
import { Resend } from "resend";
import type { EmailStatus, LeadRow } from "@/lib/db/types";
import { site } from "@/lib/site";
import { leadAlertEmail, leadReceiptEmail } from "./templates";

/* Email through Resend. Without RESEND_API_KEY (local work) emails are printed to the server
   console instead, so the whole flow can be tried without an account. */

const API_KEY = process.env.RESEND_API_KEY ?? "";
/** Must be on a domain verified in Resend, e.g. "FilNest <alerts@filnest.com>". */
const FROM = process.env.RESEND_FROM || `${site.brand} <onboarding@resend.dev>`;
/** Comma-separated inboxes that get every new lead. */
const NOTIFY_TO = (process.env.LEAD_NOTIFY_TO || site.agent.email)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
/** Send the visitor a confirmation when they left an email address. On unless set to "false". */
const AUTOREPLY = process.env.LEAD_AUTOREPLY !== "false";

let client: Resend | null = null;
const resend = () => (client ??= new Resend(API_KEY));

type Message = { to: string[]; subject: string; html: string; text: string; replyTo?: string; idempotencyKey: string };

async function send(m: Message): Promise<boolean> {
  if (!API_KEY) {
    console.info(`[email] (not sent: RESEND_API_KEY is not set)\nTo: ${m.to.join(", ")}\nSubject: ${m.subject}\n\n${m.text}\n`);
    return false;
  }
  const { error } = await resend().emails.send(
    { from: FROM, to: m.to, subject: m.subject, html: m.html, text: m.text, replyTo: m.replyTo },
    // Resend drops a repeat of the same key within 24 hours, so a retry can't double-send.
    { idempotencyKey: m.idempotencyKey },
  );
  if (error) {
    console.error(`[email] "${m.subject}" failed:`, error.name, error.message);
    return false;
  }
  return true;
}

/** Alerts the agent about a new lead and, when `receipt` is set, confirms receipt to the visitor. */
export async function sendLeadEmails(lead: LeadRow, { receipt = false }: { receipt?: boolean } = {}): Promise<EmailStatus> {
  if (!API_KEY) {
    await send({ to: NOTIFY_TO, ...leadAlertEmail(lead), idempotencyKey: `lead-alert/${lead.id}` });
    return "skipped";
  }

  const alert = leadAlertEmail(lead);
  const alerted = await send({
    to: NOTIFY_TO,
    ...alert,
    replyTo: lead.email ?? undefined,
    idempotencyKey: `lead-alert/${lead.id}`,
  });

  if (AUTOREPLY && receipt && lead.email) {
    const copy = leadReceiptEmail(lead);
    await send({
      to: [lead.email],
      ...copy,
      replyTo: NOTIFY_TO[0],
      idempotencyKey: `lead-receipt/${lead.id}`,
    });
  }

  return alerted ? "sent" : "failed";
}
