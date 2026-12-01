import type { Metadata } from "next";
import { site } from "./site";

const DEFAULT_OG_IMAGE = "/images/social/og-bel-air.jpg";

/** Page metadata with canonical URL, Open Graph and Twitter tags filled in consistently. */
export function pageMeta(m: {
  title: string;
  description: string;
  path: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  noindex?: boolean;
  /** Use the title as-is instead of appending "| brand". */
  absoluteTitle?: boolean;
}): Metadata {
  const image = m.ogImage || DEFAULT_OG_IMAGE;
  // Only the prepared social images are known to be 1200 x 630.
  const sized = image.startsWith("/images/social/");
  return {
    title: m.absoluteTitle ? { absolute: m.title } : m.title,
    description: m.description,
    alternates: { canonical: m.path },
    robots: m.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      siteName: site.brand,
      url: m.path,
      title: m.ogTitle ?? m.title,
      description: m.ogDescription ?? m.description,
      images: [sized ? { url: image, width: 1200, height: 630 } : { url: image }],
    },
    twitter: { card: "summary_large_image" },
  };
}

/** Absolute URL for structured data and feeds ("/x" -> "https://www.filnest.com/x"). */
export const absoluteUrl = (u: string) => (/^https?:\/\//.test(u) ? u : `${site.url}${u}`);

/** JSON-LD helper: renders a schema.org object as a script tag payload. */
export const jsonLd = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
