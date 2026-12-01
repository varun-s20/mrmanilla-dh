import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { IMG } from "@/components/Photo";
import { PrintBar } from "@/components/PrintBar";
import { formatPHP, listingUrl, priceLabel, sqm } from "@/lib/format";
import { LOI_CTA } from "@/lib/links";
import { getListing, getListings } from "@/lib/properties";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";
import "../../../fact-sheet.css";

export async function generateStaticParams() {
  const slugs = (await getListings()).map((p) => ({ slug: p.slug }));
  // Cache Components needs at least one entry; this one renders the 404 page.
  return slugs.length ? slugs : [{ slug: "no-listings-yet" }];
}

export async function generateMetadata({ params }: PageProps<"/properties/[slug]/fact-sheet">): Promise<Metadata> {
  const p = await getListing((await params).slug);
  if (!p) return {};
  return pageMeta({
    title: `Fact Sheet — ${p.area}`,
    description: `One-page fact sheet: ${p.lotArea ? `${sqm(p.lotArea)} ` : ""}${p.type.toLowerCase()} — ${p.address}.`,
    path: `${listingUrl(p)}/fact-sheet`,
    noindex: true,
  });
}

/* Slug read inside <Suspense> so fact sheets for listings added after the last deploy still render
   (see the listing page). */
export default function FactSheetPage({ params }: PageProps<"/properties/[slug]/fact-sheet">) {
  return (
    <Suspense fallback={null}>
      <FactSheet params={params} />
    </Suspense>
  );
}

async function FactSheet({ params }: Pick<PageProps<"/properties/[slug]/fact-sheet">, "params">) {
  const p = await getListing((await params).slug);
  if (!p) notFound();

  const room = (slug: string) => p.rooms.find((r) => r.slug === slug);
  const hero = p.rooms[0]?.photos[0];
  const concept = p.conceptGallery;
  // Two "as it is today" photos beside the hero: the first room, then the patio (or the next room
  // that has one).
  const withAsIs = p.rooms.filter((r) => r.asIs);
  const first = withAsIs[0];
  const second = withAsIs.find((r) => r.slug === "patio" && r !== first) ?? withAsIs.find((r) => r !== first);
  const asIs = [first, second].flatMap((r) => (r?.asIs ? [{ slug: r.slug, label: r.label, photo: r.asIs }] : []));
  const strip = p.factSheetStrip.flatMap(({ room: slug, photo }) => {
    const r = room(slug);
    return r?.photos[photo] ? [{ ...r.photos[photo], label: r.label }] : [];
  });

  return (
    <div className="fs-page">
      <PrintBar backHref={listingUrl(p)} />
      <article className="sheet fs">
        <div className="fs-top">
          <span className="logo">
            <Image src={site.logo.src} alt="" width={40} height={37} />
            <span className="logo__text">
              <span className="logo__name">{site.brand}</span>
              <span className="logo__sub">{site.domain}</span>
            </span>
          </span>
          <span className="fs-tag">For sale · Direct buyers only</span>
        </div>
        <div>
          <h1>{p.title}</h1>
          <p className="fs-addr">{p.address}</p>
        </div>
        <div className={`fs-hero${asIs.length ? "" : " fs-hero--solo"}`}>
          {hero && (
            <Image src={hero.src} alt={concept ? `${p.rooms[0].label} renovation concept` : hero.alt} {...IMG.concept} sizes="140mm" loading="eager" />
          )}
          {asIs.length > 0 && <div className="stack">
            {asIs.map((r, i) => (
              <figure key={r.slug}>
                <Image src={r.photo.src} alt={`${r.label} today`} {...IMG.asIs} sizes="70mm" loading="eager" />
                <figcaption>{i === 0 ? "As it is today" : `${r.label} today`}</figcaption>
              </figure>
            ))}
          </div>}
        </div>
        <div className="fs-price">
          <div><small>Asking price</small><b>{priceLabel(p)}</b></div>
          {p.reservationFee ? <div><small>Reservation fee</small><b>{formatPHP(p.reservationFee)}</b></div> : null}
          <div><small>Payment</small><b>{p.payment}</b></div>
          <div><small>Turnover</small><b>{p.turnover}</b></div>
          {p.pitch?.length || p.acceptsLOI ? (
            <p className="fs-pitch">{[...(p.pitch ?? []), ...(p.acceptsLOI ? [LOI_CTA] : [])].join("  ·  ")}</p>
          ) : null}
        </div>
        <div className="fs-cols">
          <div>
            <h2>Property details</h2>
            <table>
              <tbody>
                <tr><td>Type</td><td>{p.type}</td></tr>
                {p.lotArea ? <tr><td>Lot area</td><td>{sqm(p.lotArea)}</td></tr> : null}
                <tr><td>Orientation</td><td>{p.orientation}</td></tr>
                <tr><td>Homes</td><td>{p.homes}</td></tr>
                <tr><td>Utilities</td><td>{p.utilities}</td></tr>
                <tr><td>Parking</td><td>Up to {p.parking} spaces</td></tr>
                {p.pool && <tr><td>Pool</td><td>Private swimming pool</td></tr>}
                <tr><td>Title</td><td>{p.titleStatus}</td></tr>
                <tr><td>Negotiation</td><td>{p.negotiation}</td></tr>
              </tbody>
            </table>
          </div>
          <div>
            <h2>Highlights</h2>
            <ul>
              {p.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <h2 style={{ marginTop: "4mm" }}>Prime location</h2>
            <ul>
              {p.locationHighlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="fs-strip">
          {strip.map((s) => (
            <Image key={s.thumb} src={s.thumb} alt={concept ? `${s.label} concept` : s.alt} {...IMG.thumb} sizes="45mm" />
          ))}
        </div>
        <div className="fs-contact">
          <div>
            <small>Viewing by appointment — book at least 3 days ahead</small>
            <b>{site.agent.name}</b>
          </div>
          <div style={{ textAlign: "right" }}>
            <small>Call · WhatsApp · Viber</small>
            <b>{site.agent.phoneDisplay}</b>
          </div>
        </div>
        <p className="fs-note">
          {concept &&
            "Large images are digital renovation concepts for illustration only; furnishings, finishes and landscaping shown are not included. The property is offered in its current condition. "}
          Details are subject to verification and change without notice. See {site.domain}/privacy#disclaimer.
        </p>
      </article>
    </div>
  );
}
