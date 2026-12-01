import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { preload } from "react-dom";
import { RevealObserver } from "@/components/RevealObserver";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.brand, template: `%s | ${site.brand}` },
  description: "Direct property listings in the Philippines with clear terms and honest, room-by-room photos.",
  icons: {
    icon: [{ url: "/images/brand/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: "/images/brand/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0e1522",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Display font used in every heading; fetch it before the CSS asks for it.
  preload("/fonts/cormorant-garamond-latin-500-normal.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  const ga = site.gaMeasurementId;

  return (
    <html lang="en">
      <body>
        {children}
        <RevealObserver />
        {ga && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
            {/* The admin area isn't tracked. */}
            <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;if(!location.pathname.startsWith('/admin')){gtag('js',new Date());gtag('config','${ga}');}`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
