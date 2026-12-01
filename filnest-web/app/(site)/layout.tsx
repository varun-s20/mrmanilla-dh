import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Header, HeaderView } from "@/components/Header";
import { listingUrl, priceLabel } from "@/lib/format";
import { getFeatured, getListings } from "@/lib/properties";

/* Header, main content and footer for every public page (the fact sheet uses its own layout). */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [featured, listings] = await Promise.all([getFeatured(), getListings()]);
  const headerProps = {
    featuredUrl: listingUrl(featured),
    forSale: listings
      .filter((p) => p.status === "for-sale")
      .map((p) => ({ url: listingUrl(p), image: p.image, shortTitle: p.shortTitle, meta: `${p.area} · ${priceLabel(p)}` })),
  };

  return (
    <>
      {/* The header reads the pathname. For a listing added after the last build, the pathname
          isn't known while prerendering, so this fallback (no active link) shows briefly. */}
      <Suspense fallback={<HeaderView {...headerProps} pathname={null} />}>
        <Header {...headerProps} />
      </Suspense>
      <main id="main">{children}</main>
      <Footer featured={featured} />
    </>
  );
}
