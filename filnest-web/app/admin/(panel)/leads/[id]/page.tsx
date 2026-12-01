import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { fmtDate, fmtDateTime } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/auth";
import { waDigits } from "@/lib/email/templates";
import { LEAD_KIND_LABEL } from "@/lib/leads/options";
import { firstName, site } from "@/lib/site";
import { LeadEditor } from "./LeadEditor";

export const metadata: Metadata = { title: "Lead" };

export default async function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: lead, error } = await db.from("leads").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!lead) notFound();

  const property = lead.property_id
    ? (await db.from("properties").select("id, slug, short_title, status").eq("id", lead.property_id).maybeSingle()).data
    : null;
  const kind = LEAD_KIND_LABEL[lead.kind];
  const hello = `Hi ${lead.name.split(" ")[0]}, this is ${firstName} from ${site.brand}. Thank you for your ${kind.toLowerCase()}${
    lead.property_label ? ` for the ${lead.property_label}` : ""
  }.`;

  return (
    <>
      <div className="a-crumb">
        <Link href="/admin/leads">Leads</Link> / {lead.name}
      </div>
      <div className="a-head">
        <div>
          <h1>{lead.name}</h1>
          <p className="a-muted">
            {kind} · received {fmtDateTime(lead.created_at)}
          </p>
        </div>
        <div className="a-actions">
          <a className="a-btn" href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`}>
            <Icon name="phone" />
            Call
          </a>
          <a className="a-btn a-btn--wa" href={`https://wa.me/${waDigits(lead.phone)}?text=${encodeURIComponent(hello)}`} target="_blank" rel="noopener">
            <Icon name="wa" />
            WhatsApp
          </a>
          {lead.email && (
            <a className="a-btn a-btn--ghost" href={`mailto:${lead.email}?subject=${encodeURIComponent(`Your ${kind.toLowerCase()} — ${site.brand}`)}`}>
              <Icon name="mail" />
              Email
            </a>
          )}
        </div>
      </div>

      <div className="a-form-layout">
        <section className="a-card">
          <h2>Details</h2>
          <dl className="a-dl">
            <dt>Mobile</dt>
            <dd>{lead.phone}</dd>
            <dt>Email</dt>
            <dd>{lead.email ?? <span className="a-muted">Not given</span>}</dd>
            {lead.buyer_type && (
              <>
                <dt>I am a</dt>
                <dd>{lead.buyer_type}</dd>
              </>
            )}
            {lead.preferred_date && (
              <>
                <dt>Preferred viewing</dt>
                <dd>
                  {fmtDate(lead.preferred_date)}
                  {lead.preferred_time ? `, ${lead.preferred_time}` : ""}
                </dd>
              </>
            )}
            <dt>Property</dt>
            <dd>
              {property ? (
                <>
                  <Link className="link" href={`/admin/properties/${property.id}`}>
                    {lead.property_label || property.short_title}
                  </Link>
                  {property.status !== "draft" && (
                    <>
                      {" · "}
                      <a className="link" href={`/properties/${property.slug}`} target="_blank" rel="noopener">
                        view listing ↗
                      </a>
                    </>
                  )}
                </>
              ) : (
                lead.property_label || <span className="a-muted">General message</span>
              )}
            </dd>
            <dt>Sent from</dt>
            <dd>{lead.page_url ?? <span className="a-muted">Unknown</span>}</dd>
            <dt>Email alert</dt>
            <dd>
              {lead.email_status === "sent" && "Sent"}
              {lead.email_status === "failed" && <span className="a-badge a-badge--failed">Failed: answer from here</span>}
              {lead.email_status === "skipped" && <span className="a-muted">Not sent (email isn&apos;t set up)</span>}
              {lead.email_status === "pending" && <span className="a-muted">Sending…</span>}
            </dd>
            <dt>Consent</dt>
            <dd>Agreed to the privacy policy on {fmtDateTime(lead.consented_at)}</dd>
          </dl>
          {lead.message && (
            <>
              <h3 style={{ marginTop: 22 }}>Message</h3>
              <p className="a-msg">{lead.message}</p>
            </>
          )}
        </section>

        <div className="a-sticky">
          <LeadEditor id={lead.id} status={lead.status} notes={lead.notes} />
        </div>
      </div>
    </>
  );
}
