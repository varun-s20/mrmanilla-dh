import Image from "next/image";
import Link from "next/link";
import { Icon } from "./Icon";
import { ShareButtons } from "./ShareButtons";
import { listingUrl } from "@/lib/format";
import { links, waHello } from "@/lib/links";
import { firstName, site } from "@/lib/site";
import type { Listing } from "@/lib/types";
import { currentYear } from "@/lib/year";

export async function Footer({ featured }: { featured: Listing }) {
  const url = listingUrl(featured);
  const hello = links.wa(waHello(featured));
  const year = await currentYear();

  return (
    <>
      <footer className="footer">
        <div className="wrap">
          <div className="footer__cta">
            <div>
              <span className="eyebrow">By appointment</span>
              <h2>
                Experience it <em>in person</em>.
              </h2>
            </div>
            <div className="lux-actions">
              <Link className="btn btn--primary" href={`${url}#viewing`}>
                Arrange a private viewing
              </Link>
              <a className="btn btn--ghost-light" href={hello} target="_blank" rel="noopener">
                <Icon name="wa" />
                WhatsApp
              </a>
            </div>
          </div>
          <div className="footer__grid">
            <div>
              <Link className="logo" href="/">
                <Image src={site.logo.src} alt="" width={46} height={42} />
                <span className="logo__text">
                  <span className="logo__name">{site.brand}</span>
                  <span className="logo__sub">{site.domain}</span>
                </span>
              </Link>
              <p style={{ marginTop: 16, maxWidth: "36ch" }}>
                {site.tagline} Serving buyers across all cities of the Philippines.
              </p>
              <ShareButtons title={`${featured.title} — ${featured.address}`} />
            </div>
            <div>
              <h4>Explore</h4>
              <ul>
                <li><Link href="/">Home</Link></li>
                <li><Link href="/properties">Properties</Link></li>
                <li><Link href={url}>{featured.shortTitle}</Link></li>
                <li><Link href={`${url}#gallery`}>Photo gallery</Link></li>
                <li><Link href={`${url}/fact-sheet`}>Fact sheet (PDF)</Link></li>
              </ul>
            </div>
            <div>
              <h4>Company</h4>
              <ul>
                <li><Link href="/about">About</Link></li>
                <li><Link href="/contact">Contact</Link></li>
                <li><Link href="/privacy">Privacy policy</Link></li>
                <li><Link href="/privacy#disclaimer">Property disclaimer</Link></li>
              </ul>
            </div>
            <div>
              <h4>Talk to {firstName}</h4>
              <ul>
                <li><a href={links.tel}>{site.agent.phoneDisplay}</a></li>
                <li>
                  <a href={hello} target="_blank" rel="noopener">WhatsApp</a> · <a href={links.viber}>Viber</a>
                </li>
                <li><a href={links.mail("Property enquiry")}>{site.agent.email}</a></li>
                <li>Viewing by appointment only</li>
              </ul>
            </div>
          </div>
          <div className="footer__bottom">
            <span>
              © {year} {site.brand}. All rights reserved.
            </span>
            <span>
              Some property images are digital renovation concepts — <Link href="/privacy#disclaimer">see disclaimer</Link>. Stock photography via Unsplash.
            </span>
          </div>
        </div>
      </footer>
      <nav className="mbar" aria-label="Quick contact">
        <a href={links.tel}>
          <Icon name="phone" />
          Call
        </a>
        <a className="wa" href={hello} target="_blank" rel="noopener">
          <Icon name="wa" />
          WhatsApp
        </a>
        <a className="vb" href={links.viber}>
          <Icon name="viber" />
          Viber
        </a>
        <Link className="eq" href={`${url}#viewing`}>
          <Icon name="cal" />
          Viewing
        </Link>
      </nav>
    </>
  );
}
