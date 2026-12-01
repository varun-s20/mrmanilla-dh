import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { fetchAll } from "@/lib/db/fetch-all";
import { formatPHP } from "@/lib/format";
import { photoUrl } from "@/lib/supabase/config";
import { StatusButtons } from "./StatusButtons";

export const metadata: Metadata = { title: "Listings" };

const STATUS_LABEL = { draft: "Draft", "coming-soon": "Coming soon", "for-sale": "For sale", sold: "Sold" } as const;

export default async function PropertiesAdminPage({ searchParams }: PageProps<"/admin/properties">) {
  const { db } = await requireAdmin();
  const sp = await searchParams;
  const [{ data: props, error }, photos] = await Promise.all([
    db.from("properties").select("id, slug, status, featured, short_title, area, price, cover_photo_id, updated_at, position").order("position").order("created_at"),
    fetchAll((from, to) =>
      db.from("photos").select("id, property_id, storage_path, kind").eq("kind", "gallery").order("position").order("id").range(from, to),
    ),
  ]);
  if (error) throw new Error(error.message);

  const firstPhoto = new Map<string, string>();
  const counts = new Map<string, number>();
  const byId = new Map(photos.map((p) => [p.id, p]));
  for (const p of photos ?? []) {
    if (!firstPhoto.has(p.property_id)) firstPhoto.set(p.property_id, p.storage_path);
    counts.set(p.property_id, (counts.get(p.property_id) ?? 0) + 1);
  }
  const thumb = (id: string, cover: string | null) => {
    const path = (cover && byId.get(cover)?.storage_path) || firstPhoto.get(id);
    return path ? photoUrl(path) : null;
  };

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Listings</h1>
          <p className="a-muted">Change prices, mark a home as sold, or add the next property.</p>
        </div>
        <Link className="a-btn a-btn--gold" href="/admin/properties/new">
          + New listing
        </Link>
      </div>

      {sp.deleted && <p className="a-flash a-flash--ok">Listing deleted.</p>}

      <section className="a-card a-card--flush">
        {props.length ? (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th aria-label="Photo" />
                  <th>Listing</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Price</th>
                  <th style={{ textAlign: "right" }}>Photos</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {props.map((p) => {
                  const src = thumb(p.id, p.cover_photo_id);
                  return (
                    <tr key={p.id}>
                      <td style={{ width: 80 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                        {src ? <img className="a-thumb" src={src} alt="" loading="lazy" /> : <div className="a-thumb" />}
                      </td>
                      <td>
                        <Link className="row-link" href={`/admin/properties/${p.id}`}>
                          {p.short_title}
                        </Link>
                        {p.featured && (
                          <>
                            {" "}
                            <span className="a-badge" title="Shown on the homepage">★ Homepage</span>
                          </>
                        )}
                        <div className="a-muted" style={{ fontSize: ".8rem" }}>
                          {p.area || "No area yet"}
                        </div>
                      </td>
                      <td>
                        <span className={`a-badge a-badge--${p.status}`}>{STATUS_LABEL[p.status]}</span>
                      </td>
                      <td className="num">{p.price ? formatPHP(p.price) : <span className="a-muted">On request</span>}</td>
                      <td className="num">{counts.get(p.id) ?? 0}</td>
                      <td>
                        <div className="a-actions">
                          <Link className="a-btn a-btn--ghost a-btn--sm" href={`/admin/properties/${p.id}`}>
                            Edit
                          </Link>
                          <Link className="a-btn a-btn--ghost a-btn--sm" href={`/admin/properties/${p.id}/photos`}>
                            Photos
                          </Link>
                          {p.status !== "draft" && p.status !== "coming-soon" && (
                            <a className="a-btn a-btn--ghost a-btn--sm" href={`/properties/${p.slug}`} target="_blank" rel="noopener">
                              View ↗
                            </a>
                          )}
                          <StatusButtons id={p.id} status={p.status} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="a-empty">No listings yet. Add one, or run the seed script to load the Bel-Air II listing (README).</p>
        )}
      </section>
    </>
  );
}
