import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, Suspense } from "react";
import { Icon } from "@/components/Icon";
import { LeadForm } from "@/components/LeadForm";
import { ShareButtons } from "@/components/ShareButtons";
import { LightboxProvider, type LbItem } from "@/components/listing/Lightbox";
import { AsIsGrid, Gallery, Mosaic } from "@/components/listing/Media";
import { NearbyTabs, SubNav } from "@/components/listing/Nearby";
import { formatPHP, listingUrl, priceLabel, sqm } from "@/lib/format";
import { LOI_CTA, links, waHello, waLOI } from "@/lib/links";
import { getListing, getListings } from "@/lib/properties";
import { absoluteUrl, jsonLd, pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";
import type { Listing } from "@/lib/types";

export async function generateStaticParams() {
  const slugs = (await getListings()).map((p) => ({ slug: p.slug }));
  // Cache Components needs at least one entry; this one renders the 404 page.
  return slugs.length ? slugs : [{ slug: "no-listings-yet" }];
}

export async function generateMetadata({ params }: PageProps<"/properties/[slug]">): Promise<Metadata> {
  const p = await getListing((await params).slug);
  if (!p) return {};
  // Lead with the price when there is one: it's the first thing buyers scan for in search results.
  const price = p.price ? `${formatPHP(p.price)} — ` : "";
  return pageMeta({
    ...p.seo,
    description: price + p.seo.description,
    ogDescription: price + p.seo.ogDescription,
    path: listingUrl(p),
  });
}

const SECTIONS = [
  { id: "about", label: "The residence" },
  { id: "details", label: "Details" },
  { id: "features", label: "Features" },
  { id: "gallery", label: "Gallery" },
  { id: "as-is", label: "As it stands" },
  { id: "location", label: "Location" },
  { id: "viewing", label: "Private viewing" },
];

const onRequest = "On request";

function details(p: Listing): [string, string][] {
  return [
    ["Type", p.type],
    ["Purpose", p.status === "sold" ? "Sold" : "For sale"],
    ["Price", priceLabel(p)],
    ["Location", p.area],
    ["Lot area", sqm(p.lotArea)],
    ["Orientation", p.orientation],
    ["Floor area", sqm(p.floorArea)],
    ["Bedrooms / baths", p.bedrooms != null && p.bathrooms != null ? `${p.bedrooms} / ${p.bathrooms}` : onRequest],
    ["Homes", p.homes],
    ["Utilities", p.utilities],
    ["Parking", `Up to ${p.parking} spaces`],
    ["Payment", p.payment],
    ["Negotiation", p.negotiation],
    ["Reservation", p.reservationFee ? formatPHP(p.reservationFee) : onRequest],
    ["Title", p.titleStatus],
    ["Turnover", p.turnover],
  ];
}

/* The slug is read inside <Suspense> so listings added in the admin after the last deploy render
   on their first visit (then get cached) instead of failing: with Cache Components a route's shell
   can't depend on params it didn't know at build time. */
export default function ListingPage({ params }: PageProps<"/properties/[slug]">) {
  return (
    <Suspense fallback={<section className="section" style={{ minHeight: "100vh" }} aria-busy="true" />}>
      <Listing params={params} />
    </Suspense>
  );
}

async function Listing({ params }: Pick<PageProps<"/properties/[slug]">, "params">) {
  const p = await getListing((await params).slug);
  if (!p) notFound();

  const url = listingUrl(p);
  const all: LbItem[] = p.rooms.flatMap((r) => r.photos.map((ph) => ({ ...ph, room: r.label, slug: r.slug, asIs: r.asIs?.src })));
  const asis: LbItem[] = p.rooms.flatMap((r) => (r.asIs ? [{ ...r.asIs, room: r.label, slug: r.slug }] : []));
  // Sections that have nothing to show are left out of the page and the section menu.
  const sections = SECTIONS.filter((s) => s.id !== "as-is" || asis.length > 0);
  const num = (id: string) => String(sections.findIndex((s) => s.id === id) + 1).padStart(2, "0");
  const firstPhoto = p.rooms[0]?.photos[0]?.src ?? p.imageLarge;

  return (
    <LightboxProvider all={all} asis={asis}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "RealEstateListing",
          name: `${p.title} — ${p.area}`,
          url: `${site.url}${url}`,
          image: absoluteUrl(firstPhoto),
          about: {
            "@type": "SingleFamilyResidence",
            name: p.shortTitle,
            address: {
              "@type": "PostalAddress",
              streetAddress: p.address.replace(/, [^,]+$/, ""),
              addressLocality: p.city,
              addressRegion: "Metro Manila",
              addressCountry: "PH",
            },
            amenityFeature: [
              p.pool && { "@type": "LocationFeatureSpecification", name: "Private swimming pool", value: true },
              p.homesCount > 1 && { "@type": "LocationFeatureSpecification", name: "Guest house", value: true },
              { "@type": "LocationFeatureSpecification", name: "24/7 gated security", value: true },
            ].filter(Boolean),
          },
          offers: {
            "@type": "Offer",
            availability: p.status === "sold" ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
            ...(p.price ? { price: p.price, priceCurrency: "PHP" } : {}),
            seller: { "@type": "RealEstateAgent", name: site.brand, telephone: site.agent.phoneIntl },
          },
        })}
      />

      <div className="wrap prop-top">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/properties">Properties</Link>
          {p.crumbs.map((c) => (
            <Fragment key={c}>
              <span>/</span>
              {c}
            </Fragment>
          ))}
        </nav>
        <Mosaic picks={p.mosaic} />

        <header className="prop-head" id="overview">
          <div>
            <span className="eyebrow">
              {p.status === "sold" ? "Sold" : "For sale"} &nbsp;·&nbsp; {p.type} &nbsp;·&nbsp; Direct buyers only
            </span>
            <h1>
              {p.headline[0]}
              <br />
              <em>{p.headline[1]}</em>
            </h1>
            <div className="prop-head__addr">
              <Icon name="pin" />
              <span>{p.address}</span>
            </div>
          </div>
          <div className="prop-price">
            <small>Asking price</small>
            <strong>{priceLabel(p)}</strong>
            {p.pitch?.length ? (
              <div className="prop-price__pitch">
                {p.pitch.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            ) : null}
            {p.reservationFee ? (
              <small>
                Reservation fee &nbsp;<b style={{ color: "var(--ink)" }}>{formatPHP(p.reservationFee)}</b>
              </small>
            ) : null}
          </div>
        </header>
        <div className="lux-stats lux-stats--light">
          {p.stats.map((s) => (
            <div key={s.label}>
              <b>{s.value}</b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      <SubNav items={sections} />

      <div className="wrap listing">
        <div>
          <section className="block" id="about" aria-labelledby="a0">
            <div className="block__head"><span className="num">01</span><h2 id="a0">The residence</h2></div>
            <p className="prop-lede">{p.lede}</p>
            <p>{p.description}</p>
            <div className="notice" style={{ marginTop: 28 }}>
              <Icon name="info" />
              <span>
                <b>Property note.</b> {p.note}
                {p.conceptGallery && (
                  <>
                    {" "}Gallery images are renovation concepts{asis.length ? <>; see <a href="#as-is">As it stands</a> for the current condition</> : null}.
                  </>
                )}
              </span>
            </div>
            <div style={{ display: "flex", gap: 22, flexWrap: "wrap", marginTop: 34, alignItems: "center" }}>
              <a className="btn btn--navy btn--sm" href={`${url}/fact-sheet?print=1`} target="_blank" rel="noopener">
                <Icon name="doc" />
                Download fact sheet
              </a>
              <ShareButtons title={`${p.title} — ${p.address}`} />
            </div>
          </section>

          <section className="block" id="details" aria-labelledby="a1">
            <div className="block__head"><span className="num">02</span><h2 id="a1">Property details</h2></div>
            <dl className="details">
              {details(p).map(([dt, dd]) => (
                <div key={dt}>
                  <dt>{dt}</dt>
                  <dd>{dd}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="block" id="features" aria-labelledby="a2">
            <div className="block__head"><span className="num">03</span><h2 id="a2">Features &amp; amenities</h2></div>
            <ul className="checklist checklist--2">
              {p.features.map((f) => (
                <li key={f}>
                  <Icon name="check" />
                  {f}
                </li>
              ))}
            </ul>
          </section>

          <section className="block" id="gallery" aria-labelledby="a3">
            <div className="block__head"><span className="num">04</span><h2 id="a3">The gallery, room by room</h2></div>
            <p style={{ color: "var(--muted)" }}>
              {p.conceptGallery
                ? asis.length
                  ? "Renovation concepts for every space. Open any image to see it alongside a photograph of the room as it stands today."
                  : "Renovation concepts for every space."
                : "Every space, photographed room by room. Open any image to see it full size."}
            </p>
            <Gallery rooms={p.rooms.map((r) => ({ slug: r.slug, label: r.label, count: r.photos.length }))} />
          </section>

          {asis.length > 0 && (
            <section className="block" id="as-is" aria-labelledby="a4">
              <div className="block__head"><span className="num">{num("as-is")}</span><h2 id="a4">As it stands today</h2></div>
              <p style={{ color: "var(--muted)" }}>Real photographs of each space in its current condition, so you know exactly what you are acquiring.</p>
              <AsIsGrid />
            </section>
          )}

          <section className="block" id="location" aria-labelledby="a5">
            <div className="block__head"><span className="num">{num("location")}</span><h2 id="a5">Location &amp; surroundings</h2></div>
            <div className="nearby">
              <div className="map">
                <iframe
                  title={`Map of ${p.address}`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(p.mapQuery)}&z=16&output=embed`}
                />
              </div>
              <NearbyTabs groups={p.nearby} />
            </div>
          </section>

          <section className="block" id="viewing" aria-labelledby="v-title" style={{ marginBottom: 0 }}>
            <LeadForm
              variant="viewing"
              idPrefix="v"
              property={p}
              heading={
                <>
                  <span className="eyebrow">By appointment</span>
                  <h2 id="v-title" style={{ fontSize: "clamp(2rem,3.4vw,2.8rem)" }}>
                    Arrange a <em>private viewing.</em>
                  </h2>
                  <p style={{ color: "var(--muted)", margin: 0 }}>Please choose a date at least three days from today.</p>
                </>
              }
            />
          </section>
        </div>

        <aside className="side" aria-label="Contact the seller's representative">
          <div className="form-card">
            <div className="agent">
              <div className="agent__avatar">
                <Image src={site.logo.src} alt="" width={36} height={33} />
              </div>
              <div>
                <b>{site.agent.name}</b>
                <small>{site.brand}</small>
              </div>
            </div>
            <div className="quick">
              <a className="btn btn--navy" href={links.tel}><Icon name="phone" />Call</a>
              <a className="btn btn--wa" href={links.wa(waHello(p))} target="_blank" rel="noopener"><Icon name="wa" />Chat</a>
              <a className="btn btn--viber" href={links.viber}><Icon name="viber" />Viber</a>
            </div>
            <a className="btn btn--primary btn--block" href="#viewing" style={{ marginTop: 6 }}>
              Arrange a private viewing
            </a>
            <a className="btn btn--ghost btn--block" href={links.mail(`Enquiry: ${p.shortTitle}`)} style={{ marginTop: 8 }}>
              <Icon name="mail" />
              Email enquiry
            </a>
            <p className="small-note" style={{ textAlign: "center", marginBottom: 0 }}>
              Viewing by appointment · three days&apos; notice
            </p>
          </div>
          <div className="form-card" style={{ padding: "30px 34px" }}>
            <span className="eyebrow" style={{ marginBottom: 10 }}>Terms of sale</span>
            <ul className="terms-list">
              <li><span>Payment</span><b>{p.payment}</b></li>
              <li><span>Offers</span><b>{p.negotiation}</b></li>
              {p.reservationFee ? <li><span>Reservation</span><b>{formatPHP(p.reservationFee)}</b></li> : null}
              <li><span>Turnover</span><b>{p.turnover}</b></li>
            </ul>
            {p.acceptsLOI && (
              <a className="link-arrow terms-cta" href={links.wa(waLOI(p))} target="_blank" rel="noopener">
                {LOI_CTA} <span><Icon name="right" /></span>
              </a>
            )}
          </div>
        </aside>
      </div>
    </LightboxProvider>
  );
}
