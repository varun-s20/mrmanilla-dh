/* Site-wide settings. Every page reads from here, so a change made once shows everywhere. */

export const site = {
  brand: "FilNest",
  // TODO (client): confirm they own FilNest.com (asked 27 Nov 2026). Canonical URLs, the sitemap
  // and Open Graph tags use this domain; override with NEXT_PUBLIC_SITE_URL if it changes.
  domain: "filnest.com",
  /** Absolute origin used for canonical URLs, Open Graph tags and the sitemap. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.filnest.com",
  tagline: "Direct listings. Honest photos. Serious buyers.",
  logo: { src: "/images/brand/filnest-logo.png", width: 295, height: 270 },

  agent: {
    name: "Nelson Velasco",
    phoneDisplay: "0962 448 8936",
    /** Used for tel:, WhatsApp and Viber links. */
    phoneIntl: "+639624488936",
    // TODO (client): confirm the inbox that should receive enquiries.
    email: "hello@filnest.com",
  },

  /** Google Analytics 4 Measurement ID (e.g. "G-XXXXXXX"). Tracking stays off while empty. */
  gaMeasurementId: process.env.NEXT_PUBLIC_GA_ID ?? "",
} as const;

export const firstName = site.agent.name.split(" ")[0];
