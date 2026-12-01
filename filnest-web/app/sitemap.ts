import type { MetadataRoute } from "next";
import { listingUrl } from "@/lib/format";
import { getListings } from "@/lib/properties";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listings = await getListings();
  return [
    { url: `${site.url}/`, priority: 1 },
    ...listings.map((p) => ({ url: `${site.url}${listingUrl(p)}`, priority: 0.9 })),
    { url: `${site.url}/properties`, priority: 0.7 },
    { url: `${site.url}/about`, priority: 0.5 },
    { url: `${site.url}/contact`, priority: 0.6 },
    { url: `${site.url}/privacy`, priority: 0.3 },
  ];
}
