import type { Metadata } from "next";
import Link from "next/link";
import { ago, requestTime } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/auth";
import { LEAD_KIND_LABEL, leadStatusLabel } from "@/lib/leads/options";
import { RefreshSiteButton } from "../_components/RefreshSiteButton";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const { db } = await requireAdmin();
  const params = await searchParams;
  const now = requestTime();
  const weekAgo = new Date(now - 7 * 86_400_000).toISOString();

  const [newLeads, weekLeads, failedEmails, props, recent] = await Promise.all([
    db.from("leads").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("leads").select("id", { count: "exact", head: true }).gte("created_at", weekAgo),
    db.from("leads").select("id", { count: "exact", head: true }).eq("email_status", "failed"),
    db.from("properties").select("status"),
    db.from("leads").select("id, created_at, kind, name, phone, property_label, status").order("created_at", { ascending: false }).limit(6),
  ]);
  const count = (s: string) => props.data?.filter((p) => p.status === s).length ?? 0;

  const setup = [
    { ok: Boolean(process.env.RESEND_API_KEY), label: "Email alerts (Resend)", fix: "Set RESEND_API_KEY and RESEND_FROM." },
    { ok: Boolean(process.env.LEAD_NOTIFY_TO), label: "Alert inbox", fix: "Set LEAD_NOTIFY_TO (comma-separated)." },
    {
      ok: Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
      label: "Spam check (Cloudflare Turnstile)",
      fix: "Set NEXT_PUBLIC_TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY.",
    },
  ];

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Dashboard</h1>
          <p className="a-muted">Leads and listings at a glance.</p>
        </div>
        <RefreshSiteButton />
      </div>

      {params.password === "updated" && <p className="a-flash a-flash--ok">Your password has been changed.</p>}

      <div className="a-stats">
        <Link className="a-stat" href="/admin/leads?status=new">
          <b>{newLeads.count ?? 0}</b>
          <span>New leads to answer</span>
        </Link>
        <Link className="a-stat" href="/admin/leads">
          <b>{weekLeads.count ?? 0}</b>
          <span>Leads in the last 7 days</span>
        </Link>
        <Link className="a-stat" href="/admin/properties">
          <b>{count("for-sale")}</b>
          <span>Listings for sale</span>
        </Link>
        <Link className="a-stat" href="/admin/properties">
          <b>{count("sold")}</b>
          <span>Sold</span>
        </Link>
        <Link className="a-stat" href="/admin/properties">
          <b>{count("draft")}</b>
          <span>Drafts</span>
        </Link>
        {(failedEmails.count ?? 0) > 0 && (
          <Link className="a-stat a-stat--alert" href="/admin/leads?email=failed">
            <b>{failedEmails.count}</b>
            <span>Email alerts that failed</span>
          </Link>
        )}
      </div>

      <section className="a-card a-card--flush">
        <div className="a-card__head" style={{ padding: "18px 22px 0" }}>
          <h2>Latest leads</h2>
          <Link className="a-btn a-btn--ghost a-btn--sm" href="/admin/leads">
            All leads
          </Link>
        </div>
        {recent.data?.length ? (
          <div className="a-table-wrap">
            <table className="a-table">
              <tbody>
                {recent.data.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <Link className="row-link" href={`/admin/leads/${l.id}`}>
                        {l.name}
                      </Link>
                      <div className="a-muted" style={{ fontSize: ".8rem" }}>
                        {LEAD_KIND_LABEL[l.kind]}
                        {l.property_label ? ` · ${l.property_label}` : ""}
                      </div>
                    </td>
                    <td>{l.phone}</td>
                    <td>
                      <span className={`a-badge a-badge--${l.status}`}>{leadStatusLabel(l.status)}</span>
                    </td>
                    <td className="a-muted" style={{ whiteSpace: "nowrap" }}>
                      {ago(l.created_at, now)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="a-empty">No leads yet. Viewing requests and enquiries from the website will appear here.</p>
        )}
      </section>

      {setup.some((s) => !s.ok) && (
        <section className="a-card">
          <h2>Finish setting up</h2>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {setup
              .filter((s) => !s.ok)
              .map((s) => (
                <li key={s.label}>
                  <b>{s.label}</b> is off. <span className="a-muted">{s.fix} See README → Going live.</span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
}
