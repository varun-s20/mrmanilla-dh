import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { LeadForm } from "@/components/LeadForm";
import { IMG, Photo } from "@/components/Photo";
import { PropertyCard } from "@/components/PropertyCard";
import { Compare, RoomsGrid } from "@/components/RoomsGrid";
import { toCard } from "@/lib/cards";
import { formatPHP, listingUrl, photoCount, priceLabel, sqm } from "@/lib/format";
import { LOI_CTA, links, waHello, waLOI } from "@/lib/links";
import { getFeatured, getProperties } from "@/lib/properties";
import { jsonLd, pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const P = await getFeatured();
  const price = P.price ? `${formatPHP(P.price)}, priced to sell fast. ` : "";
  return pageMeta({
    title: "Bel-Air II Makati House & Lot for Sale",
    description: `For sale${P.price ? ` at ${formatPHP(P.price)}` : ""}: a rare 502 sqm east-facing end lot in Bel-Air II, Makati with a main house, separate guest house, private pool and up to 11 parking spaces. Clean title, cash purchase.`,
    path: "/",
    ogTitle: "For Sale: Rare Family Home in Bel-Air II, Makati — 502 sqm",
    ogDescription: `${price}Main house + guest house, private pool, up to 11 parking, clean title. Minutes from Greenbelt, Glorietta and the Makati CBD. Direct buyers only.`,
  });
}

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const spell = (n: number) => WORDS[n] ?? String(n);

export default async function HomePage() {
  const [P, properties] = await Promise.all([getFeatured(), getProperties()]);
  const url = listingUrl(P);
  // The featured listing first, then up to four more (live or coming soon).
  const collection = [P, ...properties.filter((p) => p.id !== P.id).slice(0, 4)].map(toCard);
  const total = photoCount(P);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "RealEstateAgent",
          name: site.brand,
          url: `${site.url}/`,
          logo: `${site.url}${site.logo.src}`,
          telephone: site.agent.phoneIntl,
          areaServed: "Philippines",
        })}
      />

      {/* HERO */}
      <section className="lux-hero" aria-labelledby="hero-title">
        <div className="lux-hero__bg">
          <Image src="/images/property/front-house/hero-backdrop.jpg" alt="" aria-hidden="true" {...IMG.backdrop} sizes="100vw" loading="eager" />
        </div>
        <div className="wrap lux-hero__grid">
          <div className="reveal">
            <span className="kicker">Bel-Air II &nbsp;·&nbsp; Makati City</span>
            <h1 id="hero-title">
              A rare address,
              <br />
              <em>in the heart of Makati.</em>
            </h1>
            <p className="lead">
              Two separate homes on a single {sqm(P.lotArea)} east-facing end lot, set inside one of Makati&apos;s most prestigious 24/7 gated
              villages. Ready for a growing family, an investor, or a developer with a vision.
            </p>
            {P.pitch?.length ? (
              <p className="pitch">
                {P.pitch.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
            ) : null}
            <div className="lux-hero__terms">
              <div>
                <span>Asking price</span>
                <strong>{priceLabel(P)}</strong>
              </div>
              {P.reservationFee ? (
                <div>
                  <span>Reservation</span>
                  <strong>{formatPHP(P.reservationFee)}</strong>
                </div>
              ) : null}
            </div>
            <div className="lux-actions">
              <Link className="btn btn--primary" href={`${url}#viewing`}>
                Arrange a private viewing
              </Link>
              <Link className="btn btn--ghost-light" href={url}>
                Explore the residence
              </Link>
            </div>
            {P.acceptsLOI && (
              <div className="lux-loi">
                <a className="link-arrow" href={links.wa(waLOI(P))} target="_blank" rel="noopener">
                  {LOI_CTA} <span><Icon name="right" /></span>
                </a>
              </div>
            )}
          </div>
          <figure className="lux-hero__art reveal reveal-d1">
            <div className="lux-hero__frame">
              <Image
                src="/images/property/front-house/belair-front-house-001-c.jpg"
                alt="Renovation concept of the Bel-Air II front house with tropical landscaping, Comet St., Makati"
                width={580}
                height={615}
                sizes="(max-width: 980px) 90vw, 580px"
                loading="eager"
                fetchPriority="high"
              />
            </div>
            <span className="lux-hero__cap">Renovation concept</span>
            <Link className="lux-hero__asis" href={`${url}#as-is`}>
              <Image src="/images/property/as-is/as-is-front-house.jpg" alt="The Bel-Air II front house as it stands today" {...IMG.asIs} sizes="210px" />
              <span>As it stands today</span>
              <small>Every room · real photos</small>
            </Link>
          </figure>
        </div>
        <div className="wrap">
          <div className="lux-stats reveal reveal-d2">
            <div><b>{sqm(P.lotArea)}</b><span>Lot area</span></div>
            <div><b>{spell(P.homesCount)}</b><span>Separate homes</span></div>
            <div><b>{spell(P.parking)}</b><span>Parking spaces</span></div>
            <div><b>Private</b><span>Swimming pool</span></div>
            <div><b>Clean</b><span>Title</span></div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[0, 1].map((k) => (
            <MarqueeItems key={k} pitch={P.pitch ?? []} />
          ))}
        </div>
      </div>

      {/* 01 THE RESIDENCE */}
      <section className="section" aria-labelledby="res-title">
        <div className="wrap">
          <div className="intro">
            <div className="reveal">
              <span className="eyebrow"><span className="num">01</span> The Residence</span>
              <h2 id="res-title">
                Two homes.
                <br />
                <em>One exceptional address.</em>
              </h2>
            </div>
            <div className="reveal reveal-d1">
              <p className="intro__statement">
                An existing family home, offered in its current condition, on one of the most tightly held streets in Makati. Renovate it, modernise
                it, or reimagine it entirely.
              </p>
              <dl className="spec">
                <div><dt>Lot area</dt><dd>{sqm(P.lotArea)}, east-facing end lot</dd></div>
                <div><dt>Homes</dt><dd>{P.homes}</dd></div>
                <div><dt>Utilities</dt><dd>{P.utilities}</dd></div>
                <div><dt>Parking</dt><dd>Up to {P.parking} spaces</dd></div>
                <div><dt>Leisure</dt><dd>Private swimming pool</dd></div>
                <div><dt>Potential</dt><dd>Two 3-storey homes*</dd></div>
              </dl>
              <p className="small-note">*Subject to applicable regulations.</p>
              <Link className="link-arrow" href={`${url}#details`}>
                Full property details <span><Icon name="right" /></span>
              </Link>
            </div>
          </div>
          <div className="triptych">
            <Triptych src="/images/property/living-room/belair-living-room-016-c.jpg" alt="Living room renovation concept with spiral staircase" label="The Living Room" />
            <Triptych src="/images/property/patio/belair-patio-042-c.jpg" alt="Patio and pool renovation concept" label="The Patio" delay={1} />
            <Triptych src="/images/property/dining-room/belair-dining-room-034-c.jpg" alt="Dining room renovation concept opening to the garden" label="The Dining Room" delay={2} />
          </div>
        </div>
      </section>

      {/* 02 THE SPACES */}
      <section className="section section--ink" aria-labelledby="rooms-title">
        <div className="wrap">
          <div className="section-head reveal">
            <div>
              <span className="eyebrow"><span className="num">02</span> The Spaces</span>
              <h2 id="rooms-title">
                Walk through it, <em>room by room.</em>
              </h2>
            </div>
            <p className="lead">
              {total === 68 ? "Sixty-eight" : total} photographs across {P.rooms.length === 11 ? "eleven" : P.rooms.length} spaces, arranged exactly as the home is laid out.
            </p>
          </div>
          <RoomsGrid listing={P} />
        </div>
      </section>

      {/* 03 TODAY & TOMORROW */}
      <section className="section section--paper" aria-labelledby="vision-title">
        <div className="wrap">
          <div className="section-head reveal">
            <div>
              <span className="eyebrow"><span className="num">03</span> Today &amp; Tomorrow</span>
              <h2 id="vision-title">
                See it as it is.
                <br />
                <em>Imagine what it can be.</em>
              </h2>
            </div>
            <p className="lead">
              Every concept sits beside a real photograph of the room as it stands today — so you can judge the potential with complete clarity.
            </p>
          </div>
          <Compare listing={P} />
          <div className="notice reveal" style={{ marginTop: 44 }}>
            <Icon name="info" />
            <span>
              Concept images are digital renovation visualisations, shown for illustration only. Furniture, finishes and landscaping are not included.
              The property is offered in its current condition. <Link href="/privacy#disclaimer">Property disclaimer</Link>
            </span>
          </div>
        </div>
      </section>

      {/* 04 THE ADDRESS */}
      <section className="address" aria-labelledby="loc-title">
        <div className="address__bg">
          <Photo src="/images/stock/plsm-makati-skyline-night.jpg" alt="" aria-hidden="true" {...IMG.stock} sizes="100vw" />
        </div>
        <div className="wrap reveal">
          <span className="eyebrow">
            <span className="num" style={{ color: "var(--gold-2)" }}>04</span> The Address
          </span>
          <h2 id="loc-title">
            A quiet village street,
            <br />
            <em>minutes from the CBD.</em>
          </h2>
          <p className="lead">
            Bel-Air II sits within Makati&apos;s exclusive, 24/7 secured Bel-Air Village — walking distance to Makati Medical Center and minutes from
            Greenbelt, Glorietta, Landmark and the business district.
          </p>
          <Link className="btn btn--ghost-light" href={`${url}#location`}>
            View the map
          </Link>
        </div>
      </section>
      <section className="section" style={{ paddingTop: "clamp(60px,7vw,100px)" }} aria-label="Nearby">
        <div className="wrap">
          <div className="nearby-cols reveal">
            <NearbyCol icon="hospital" title="Healthcare" items={[["Makati Medical Center", "Walking distance"], ["Medical Plaza Makati", "Nearby"], ["St. Luke's BGC", "Approx. 20–25 min"]]} />
            <NearbyCol icon="bag" title="Shopping" items={[["Greenbelt & Glorietta", "Minutes"], ["Landmark & SM Makati", "Minutes"], ["Power Plant, Rockwell", "Approx. 5–12 min"]]} />
            <NearbyCol icon="school" title="Education" items={[["Asian Institute of Management", "Makati CBD"], ["Colegio San Agustin", "Makati"], ["Assumption College", "San Lorenzo"]]} />
            <NearbyCol icon="road" title="Access" items={[["Makati CBD / Ayala Ave", "Minutes"], ["EDSA & Buendia", "Nearby"], ["NAIA airport", "Approx. 30–45 min"]]} />
          </div>
          <p className="small-note">Travel times are approximate and depend on traffic.</p>
        </div>
      </section>

      {/* 05 ACQUISITION */}
      <section className="section section--ink" aria-labelledby="steps-title">
        <div className="wrap">
          <div className="section-head reveal">
            <div>
              <span className="eyebrow"><span className="num">05</span> Acquisition</span>
              <h2 id="steps-title">
                From first viewing
                <br />
                <em>to your keys.</em>
              </h2>
            </div>
            <p className="lead">A clear, private process for serious direct buyers.</p>
          </div>
          <ol className="timeline reveal">
            <li><b>Private viewing</b><p>By appointment only, booked at least three days ahead.</p></li>
            <li><b>Walk the property</b><p>Both homes, the pool and the grounds, in person.</p></li>
            <li><b>Letter of Intent</b><p>Submit your LOI with your offer and terms.</p></li>
            <li><b>Reservation</b><p>Secure the property with a {P.reservationFee ? formatPHP(P.reservationFee) : "reservation"} reservation fee.</p></li>
            <li><b>Turnover</b><p>Cash purchase, clean title, turnover within one month.</p></li>
          </ol>
        </div>
      </section>

      {/* 06 THE COLLECTION */}
      <section className="section" aria-labelledby="col-title">
        <div className="wrap">
          <div className="section-head reveal">
            <div>
              <span className="eyebrow"><span className="num">06</span> The Collection</span>
              <h2 id="col-title">
                Now offering, <em>and coming soon.</em>
              </h2>
            </div>
            <Link className="link-arrow" href="/properties" style={{ justifySelf: "end" }}>
              All properties <span><Icon name="right" /></span>
            </Link>
          </div>
          <div className="grid grid--3 reveal">
            {collection.map((c, i) => (
              <PropertyCard key={c.id} card={c} featured={i === 0} />
            ))}
          </div>
        </div>
      </section>

      {/* ENQUIRY */}
      <section className="section section--sand" id="enquire" aria-labelledby="enq-title">
        <div className="wrap enquire">
          <div className="reveal">
            <span className="eyebrow">Private enquiries</span>
            <h2 id="enq-title">
              Request the <em>complete details.</em>
            </h2>
            <p className="lead">
              Speak directly with {site.agent.name} for the full property information or to arrange a private viewing. Serious direct buyers only.
            </p>
            <ul className="checklist" style={{ maxWidth: 440, marginTop: 30 }}>
              <li><Icon name="phone" /><a href={links.tel}>{site.agent.phoneDisplay}</a></li>
              <li><Icon name="wa" /><a href={links.wa(waHello(P))} target="_blank" rel="noopener">WhatsApp</a></li>
              <li><Icon name="viber" /><a href={links.viber}>Viber</a></li>
            </ul>
          </div>
          <LeadForm
            variant="enquiry"
            idPrefix="e"
            property={P}
            className="form-card reveal reveal-d1"
            submitClass="btn btn--navy btn--block"
            heading={
              <>
                <h3>Send an enquiry</h3>
                <p style={{ color: "var(--muted)", fontSize: ".92rem", margin: 0 }}>We usually reply the same day.</p>
              </>
            }
          />
        </div>
      </section>
    </>
  );
}

function MarqueeItems({ pitch }: { pitch: string[] }) {
  return (
    <>
      {pitch.map((line) => (
        <span key={line}>{line}</span>
      ))}
      <span>Bel-Air II, Makati</span>
      <span>East-facing end lot</span>
      <span>Main house &amp; guest house</span>
      <span>Private swimming pool</span>
      <span>Up to eleven cars</span>
      <span>Turnover within one month</span>
    </>
  );
}

function Triptych({ src, alt, label, delay }: { src: string; alt: string; label: string; delay?: 1 | 2 }) {
  return (
    <figure className={`reveal${delay ? ` reveal-d${delay}` : ""}`}>
      <div className="ph">
        <Image src={src} alt={alt} {...IMG.concept} sizes="(max-width: 640px) 100vw, 40vw" />
      </div>
      <figcaption>
        <b>{label}</b>Concept
      </figcaption>
    </figure>
  );
}

function NearbyCol({ icon, title, items }: { icon: "hospital" | "bag" | "school" | "road"; title: string; items: [string, string][] }) {
  return (
    <div>
      <h3>
        <span><Icon name={icon} /></span>
        {title}
      </h3>
      <ul>
        {items.map(([name, note]) => (
          <li key={name}>
            {name}
            <span>{note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
