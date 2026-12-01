import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { IMG, Photo } from "@/components/Photo";
import { PropertyBrowser, PropertyBrowserView } from "@/components/PropertyBrowser";
import { toCard } from "@/lib/cards";
import { links } from "@/lib/links";
import { getProperties } from "@/lib/properties";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({
  title: "Properties for Sale in the Philippines",
  description:
    `Browse houses, lots and condominiums for sale from ${site.brand} — starting with a rare 502 sqm family home in Bel-Air II, Makati. More listings coming soon.`,
  path: "/properties",
  ogTitle: `Properties for Sale | ${site.brand}`,
  ogDescription: "Direct listings with honest photos. Now selling: Bel-Air II, Makati.",
});

export default async function PropertiesPage() {
  const cards = (await getProperties()).map(toCard);
  return (
    <>
      <section className="phero">
        <div className="phero__bg">
          <Photo src="/images/stock/plsm-makati-skyline-night.jpg" alt="" aria-hidden="true" {...IMG.stock} sizes="100vw" loading="eager" />
        </div>
        <div className="wrap">
          <span className="eyebrow">Buy</span>
          <h1>Properties for sale</h1>
          <p className="lead">
            Direct listings with clear terms and honest photos. We&apos;re starting with one exceptional home in Bel-Air II — the next five listings are on
            their way.
          </p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap">
          {/* The filter reads ?type= from the URL; the unfiltered grid is prerendered as the fallback. */}
          <Suspense fallback={<PropertyBrowserView cards={cards} />}>
            <PropertyBrowser cards={cards} />
          </Suspense>
        </div>
      </section>
      <section className="section section--sand">
        <div className="wrap split">
          <div className="reveal">
            <span className="eyebrow">Be first in line</span>
            <h2>Want to hear about the next listing first?</h2>
            <p className="lead">Tell us what you&apos;re looking for — area, type and budget — and we&apos;ll message you before new properties go public.</p>
            <a className="btn btn--wa" href={links.wa("Hi, I'm looking for a property. Can you let me know when something matches?")} target="_blank" rel="noopener">
              <Icon name="wa" />
              Message us on WhatsApp
            </a>
          </div>
          <div className="split__media reveal">
            <Photo src="/images/stock/plsm-house-keys.jpg" alt="House keys on a table beside a small model house" {...IMG.stock} sizes="(max-width: 980px) 100vw, 45vw" />
          </div>
        </div>
      </section>
    </>
  );
}
