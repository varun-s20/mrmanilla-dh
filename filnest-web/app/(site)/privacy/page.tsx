import { links } from "@/lib/links";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({
  title: "Privacy Policy & Property Disclaimer",
  description:
    `How ${site.brand} handles your personal data under the Data Privacy Act of 2012, and important notes about listing information and renovation concept images.`,
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <>
      <section className="phero" style={{ padding: "clamp(50px,6vw,80px) 0" }}>
        <div className="phero__bg" />
        <div className="wrap">
          <span className="eyebrow">Legal</span>
          <h1>Privacy policy &amp; property disclaimer</h1>
          <p className="lead">Last updated: November 2026</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap prose">
          {/* TODO (client): have this reviewed by your lawyer before launch, and add your registered business name and address. */}
          <h2>Privacy policy</h2>
          <p>
            {site.brand} (&quot;we&quot;, &quot;us&quot;) respects your privacy and handles personal information in line with the Data Privacy Act of 2012
            (Republic Act No. 10173).
          </p>
          <h3>What we collect</h3>
          <ul>
            <li>
              Details you give us in our forms or messages: your name, mobile number, email address, preferred viewing date and time, buyer type and
              your message.
            </li>
            <li>Basic, anonymous website statistics (for example, pages viewed) if website analytics are switched on.</li>
          </ul>
          <h3>How we use it</h3>
          <ul>
            <li>To reply to your enquiry, arrange and confirm viewings, and send you the property information you asked for.</li>
            <li>To let you know about future listings, only if you&apos;ve asked us to.</li>
          </ul>
          <p>
            When you send one of our forms, your details are stored securely in our database and emailed to our agent so we can reply. If you give
            an email address, we also send you a copy of your request. We don&apos;t sell or rent your personal information to anyone.
          </p>
          <p>
            To keep out spam, our forms use Cloudflare Turnstile, which may check your browser before a form is sent. We also keep a scrambled
            (hashed) version of your IP address to limit repeated submissions; the address itself is never stored. Our service providers (website
            hosting, database and email delivery) process this information only on our behalf.
          </p>
          <h3>How long we keep it</h3>
          <p>We keep enquiry details only as long as needed to handle your enquiry or a resulting transaction, or as required by law.</p>
          <h3>Your rights</h3>
          <p>
            You may ask to access, correct or delete the personal information we hold about you, or withdraw your consent, at any time. Contact us at{" "}
            <a href={links.mail("Property enquiry")}>{site.agent.email}</a> or {site.agent.phoneDisplay}.
          </p>

          <h2 id="disclaimer">Property disclaimer</h2>
          <h3>Renovation concept images</h3>
          <p>
            Most images in our property galleries are <b>digital renovation concepts</b>. They show one possible way the spaces could look after
            renovation and are provided for illustration only. Furniture, décor, finishes, fixtures, landscaping and architectural changes shown in
            these concepts are <b>not included</b> in the sale and do not represent the property&apos;s present condition. Each concept includes an inset
            photo of the room as it is today, and our &quot;As it is today&quot; section shows the actual current condition of each space.
          </p>
          <h3>Sold in its current condition</h3>
          <p>
            The Bel-Air II property is an existing home offered in its current, as-is condition. Buyers are encouraged to inspect the property in person
            and to carry out their own due diligence, including title verification and technical inspections.
          </p>
          <h3>Listing information</h3>
          <p>
            All property details, measurements, prices and terms are provided in good faith and are subject to verification, change, prior sale or
            withdrawal without notice. Information on this website does not form part of any offer or contract. Redevelopment potential is subject to
            applicable laws, village rules and permits.
          </p>
          <h3>Distances and travel times</h3>
          <p>Distances and travel times to nearby places are approximate and depend on traffic and route.</p>
          <h3>Who can buy land in the Philippines</h3>
          <p>
            Under the Philippine Constitution, land is generally reserved for Filipino citizens and qualified Philippine corporations. Former
            natural-born Filipinos and dual citizens may be eligible under specific laws. This is general information, not legal advice — please
            consult a qualified lawyer about your own situation before making an offer.
          </p>
          <h3>Not financial or legal advice</h3>
          <p>Nothing on this website is financial, tax or legal advice. Buyers should obtain independent professional advice.</p>
        </div>
      </section>
    </>
  );
}
