import type { Metadata } from "next";
import Link from "next/link";
import { ago, requestTime } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/auth";
import type { LeadStatus } from "@/lib/db/types";
import { LEAD_KIND_LABEL, LEAD_STATUSES, leadStatusLabel } from "@/lib/leads/options";

export const metadata: Metadata = { title: "Leads" };

const PER_PAGE = 50;

/** Characters that mean something in PostgREST filters are dropped from the search box. */
const cleanQuery = (q: string) => q.replace(/[^\p{L}\p{N}@.+\-\s']/gu, " ").trim().slice(0, 60);

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  const { db } = await requireAdmin();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const status = LEAD_STATUSES.some((s) => s.value === one(sp.status)) ? (one(sp.status) as LeadStatus) : null;
  const failedOnly = one(sp.email) === "failed";
  const q = cleanQuery(one(sp.q));
  const page = Math.max(1, Number.parseInt(one(sp.page), 10) || 1);
  const now = requestTime();

  let query = db
    .from("leads")
    .select("id, created_at, kind, status, name, phone, email, property_label, preferred_date, email_status", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (status) query = query.eq("status", status);
  else query = query.neq("status", "spam");
  if (failedOnly) query = query.eq("email_status", "failed");
  if (q) {
    const like = `%${q.replace(/\s+/g, "%")}%`;
    query = query.or(`name.ilike.${like},phone.ilike.${like},email.ilike.${like},property_label.ilike.${like}`);
  }
  const res = await query;
  // A page past the end (e.g. after deleting leads) answers 416 "range not satisfiable".
  const pastEnd = res.error?.code === "PGRST103";
  if (res.error && !pastEnd) throw new Error(res.error.message);
  const leads = res.data ?? [];
  const count = res.count;
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER_PAGE));

  const href = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const merged = { status: status ?? "", q, email: failedOnly ? "failed" : "", page: "", ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/leads?${s}` : "/admin/leads";
  };
  const exportHref = `/admin/leads/export${status ? `?status=${status}` : ""}`;

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Leads</h1>
          <p className="a-muted">Every viewing request, enquiry and message sent from the website.</p>
        </div>
        <a className="a-btn a-btn--ghost" href={exportHref} download>
          Download CSV
        </a>
      </div>

      {one(sp.deleted) && <p className="a-flash a-flash--ok">Lead deleted.</p>}

      <div className="a-toolbar">
        <nav className="a-tabs" aria-label="Filter by status">
          <Link href={href({ status: null, page: null })} aria-current={!status ? "page" : undefined}>
            All
          </Link>
          {LEAD_STATUSES.map((s) => (
            <Link key={s.value} href={href({ status: s.value, page: null })} aria-current={status === s.value ? "page" : undefined}>
              {s.label}
            </Link>
          ))}
        </nav>
        <form className="a-search" action="/admin/leads" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <input className="a-input" type="search" name="q" defaultValue={q} placeholder="Name, phone, email or property" aria-label="Search leads" />
          <button className="a-btn a-btn--ghost" type="submit">
            Search
          </button>
        </form>
      </div>

      {failedOnly && (
        <p className="a-flash a-flash--info">
          Showing leads whose email alert failed. They are saved; answer them from here. <Link className="link" href={href({ email: null })}>Show all</Link>
        </p>
      )}

      <section className="a-card a-card--flush">
        {leads.length ? (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Received</th>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Mobile</th>
                  <th>Property</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td className="a-muted" style={{ whiteSpace: "nowrap" }}>
                      {ago(l.created_at, now)}
                    </td>
                    <td>
                      <Link className="row-link" href={`/admin/leads/${l.id}`}>
                        {l.name}
                      </Link>
                      {l.email_status === "failed" && (
                        <>
                          {" "}
                          <span className="a-badge a-badge--failed" title="The email alert for this lead failed">
                            email failed
                          </span>
                        </>
                      )}
                    </td>
                    <td>{LEAD_KIND_LABEL[l.kind]}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <a className="link" href={`tel:${l.phone.replace(/[^\d+]/g, "")}`}>
                        {l.phone}
                      </a>
                    </td>
                    <td>{l.property_label || <span className="a-muted">—</span>}</td>
                    <td>
                      <span className={`a-badge a-badge--${l.status}`}>{leadStatusLabel(l.status)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="a-empty">
            {pastEnd ? (
              <>
                This page is empty. <Link className="link" href={href({ page: null })}>Go to the newest leads</Link>
              </>
            ) : q || status || failedOnly ? (
              "No leads match."
            ) : (
              "No leads yet."
            )}
          </p>
        )}
        {pages > 1 && (
          <div className="a-pager">
            <span className="a-muted">
              Page {page} of {pages} · {count} leads
            </span>
            {page > 1 && (
              <Link className="a-btn a-btn--ghost a-btn--sm" href={href({ page: String(page - 1) })}>
                Newer
              </Link>
            )}
            {page < pages && (
              <Link className="a-btn a-btn--ghost a-btn--sm" href={href({ page: String(page + 1) })}>
                Older
              </Link>
            )}
          </div>
        )}
      </section>
    </>
  );
}
