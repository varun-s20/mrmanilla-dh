import { Icon, type IconName } from "@/components/Icon";
import { LeadForm } from "@/components/LeadForm";
import { links, waHello } from "@/lib/links";
import { getFeatured } from "@/lib/properties";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({
  title: "Contact Us",
  description:
    `Contact ${site.agent.name} of ${site.brand} by phone, WhatsApp, Viber or email for property details or to book a private viewing in Bel-Air II, Makati.`,
  path: "/contact",
  ogTitle: `Contact ${site.brand}`,
});

export default async function ContactPage() {
  const P = await getFeatured();
  const channels: { icon: IconName; label: string; href: string; value: string; external?: boolean }[] = [
    { icon: "phone", label: "Call", href: links.tel, value: site.agent.phoneDisplay },
    { icon: "wa", label: "WhatsApp", href: links.wa(waHello(P)), value: site.agent.phoneDisplay, external: true },
    { icon: "viber", label: "Viber", href: links.viber, value: site.agent.phoneDisplay },
    { icon: "mail", label: "Email", href: links.mail(`Enquiry: ${P.shortTitle}`), value: site.agent.email },
  ];

  return (
    <>
      <section className="section section--navy" style={{ paddingTop: "clamp(56px,7vw,96px)" }}>
        <div className="wrap enquire">
          <div>
            <span className="eyebrow" style={{ color: "var(--gold)" }}>Contact</span>
            <h1 style={{ color: "#fff" }}>Let&apos;s talk.</h1>
            <p className="lead" style={{ color: "#b9c4d8" }}>
              For complete property details or to schedule your private viewing, reach {site.agent.name} directly. Viewing is by appointment only —
              please book at least 3 days in advance.
            </p>
            <ul className="contact-list">
              {channels.map((c) => (
                <li key={c.label}>
                  <a href={c.href} {...(c.external ? { target: "_blank", rel: "noopener" } : {})}>
                    <span><Icon name={c.icon} /></span>
                    <span>
                      <small>{c.label}</small>
                      <span>{c.value}</span>
                    </span>
                  </a>
                </li>
              ))}
              <li>
                <div>
                  <span><Icon name="pin" /></span>
                  <span>
                    <small>Featured property</small>
                    {P.address}
                  </span>
                </div>
              </li>
            </ul>
          </div>
          <LeadForm variant="contact" idPrefix="c" property={P} heading={<h2 style={{ fontSize: "1.6rem" }}>Send a message</h2>} />
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <div className="map" style={{ minHeight: 380 }}>
            <iframe
              title={`Map of ${P.area}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(P.mapQuery)}&z=15&output=embed`}
            />
          </div>
        </div>
      </section>
    </>
  );
}
