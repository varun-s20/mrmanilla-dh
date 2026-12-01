import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { parseNearby, parseStats } from "@/lib/db/assemble";
import { NEARBY_GROUPS } from "@/lib/nearby";
import { PropertyTabs } from "../PropertyTabs";
import { PropertyForm, type PropertyFormValues } from "./PropertyForm";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditPropertyPage({ params, searchParams }: PageProps<"/admin/properties/[id]">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: p, error } = await db.from("properties").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!p) notFound();

  const join = (a: string[]) => a.join("\n");
  const nearby = parseNearby(p.nearby);
  const values: PropertyFormValues = {
    ...p,
    crumbs: join(p.crumbs),
    pitch: join(p.pitch),
    features: join(p.features),
    highlights: join(p.highlights),
    location_highlights: join(p.location_highlights),
    stats: parseStats(p.stats)
      .map((s) => `${s.value} | ${s.label}`)
      .join("\n"),
    nearby: Object.fromEntries(
      NEARBY_GROUPS.map((g) => [g.key, (nearby.find((n) => n.key === g.key)?.items ?? []).map((i) => (i.note ? `${i.name} | ${i.note}` : i.name)).join("\n")]),
    ),
  };

  return (
    <>
      <div className="a-crumb">
        <Link href="/admin/properties">Listings</Link> / {p.short_title}
      </div>
      <div className="a-head">
        <div>
          <h1>{p.short_title}</h1>
          <PropertyTabs id={p.id} active="details" />
        </div>
      </div>
      {sp.created && (
        <p className="a-flash a-flash--ok">
          Draft created. Fill in the details, add photos on the Photos tab, then set the status to <b>For sale</b> to publish.
        </p>
      )}
      <PropertyForm values={values} />
    </>
  );
}
