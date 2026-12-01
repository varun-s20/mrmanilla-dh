import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { IMG, Photo } from "@/components/Photo";
import { listingUrl } from "@/lib/format";
import { links } from "@/lib/links";
import { getFeatured } from "@/lib/properties";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({
  title: "About Us",
  description:
    `${site.brand} lists homes and land for serious, direct buyers across the Philippines — with clear terms and honest, room-by-room photos.`,
  path: "/about",
  ogTitle: `About ${site.brand}`,
});

const VALUES: { icon: IconName; title: string; text: string }[] = [
  { icon: "camera", title: "Honest photos", text: "Concept images are always shown next to real, as-is photos of each room." },
  { icon: "doc", title: "Clear terms", text: "Price basis, payment, reservation and turnover are stated up front." },
  { icon: "phone", title: "Direct contact", text: "Call, WhatsApp or Viber the person handling the sale." },
  { icon: "shield", title: "Serious buyers", text: "Viewings by appointment, so every visit is focused and private." },
];

export default async function AboutPage() {
  const featured = await getFeatured();
  return (
    <>
      <section className="phero">
        <div className="phero__bg">
          <Photo src="/images/stock/plsm-city-lights.jpg" alt="" aria-hidden="true" {...IMG.stock} sizes="100vw" loading="eager" />
        </div>
        <div className="wrap">
          <span className="eyebrow">About us</span>
          <h1>Property, listed the honest way.</h1>
          <p className="lead">
            {site.brand} connects serious buyers directly with exceptional homes and land — starting in Makati, and growing across the Philippines.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <div className="reveal">
            <span className="eyebrow">Our story</span>
            <h2>One home first. Then the next.</h2>
            {/* TODO (client): replace with your own story, background and credentials. */}
            <p className="lead">
              We&apos;re starting with a single, carefully presented property: a rare family home in Bel-Air II, Makati. Every listing that follows will
              get the same treatment.
            </p>
            <p>
              That means clear terms from day one, real photos of every room as it is today, and a direct line to the person who can answer your
              questions — no runaround, no hidden surprises.
            </p>
            <Link className="btn btn--primary" href={listingUrl(featured)}>
              <Icon name="home" />
              See the Bel-Air II home
            </Link>
          </div>
          <div className="split__media reveal">
            <Photo src="/images/stock/plsm-filipino-family.jpg" alt="A family relaxing together at home" {...IMG.stock} sizes="(max-width: 980px) 100vw, 45vw" />
          </div>
        </div>
      </section>

      <section className="section section--sand">
        <div className="wrap">
          <div className="section-head reveal">
            <div>
              <span className="eyebrow">What we stand for</span>
              <h2>How we list every property</h2>
            </div>
          </div>
          <div className="tiles reveal">
            {VALUES.map((v) => (
              <div className="tile" key={v.title}>
                <div className="tile__icon">
                  <Icon name={v.icon} />
                </div>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <div className="split__media reveal">
            <Photo src="/images/stock/plsm-handshake-deal.jpg" alt="Two people shaking hands over signed documents" {...IMG.stock} sizes="(max-width: 980px) 100vw, 45vw" />
          </div>
          <div className="reveal">
            <span className="eyebrow">Selling a property?</span>
            <h2>Let&apos;s talk about your listing.</h2>
            <p className="lead">If you own a home or lot you&apos;d like presented to serious buyers, get in touch with {site.agent.name}.</p>
            <div className="hero__actions">
              <a className="btn btn--navy" href={links.tel}>
                <Icon name="phone" />
                Call
              </a>
              <a className="btn btn--wa" href={links.wa("Hi, I'd like to talk about listing my property with you.")} target="_blank" rel="noopener">
                <Icon name="wa" />
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
