import type { NextConfig } from "next";

// Slug of the first listing. Old static-site links (shared with the client on the
// Vercel previews) point at bel-air-property.html, so they redirect here.
const BEL_AIR = "/properties/bel-air-ii-makati-house-and-lot";

// Listing photos live in Supabase Storage; next/image may only fetch from that bucket.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).hostname : "";
// The local Supabase stack (supabase start) runs on 127.0.0.1, which next/image blocks by default.
const localSupabase = supabaseHost === "127.0.0.1" || supabaseHost === "localhost";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,

  images: {
    remotePatterns: supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/listing-photos/**`)] : [],
    dangerouslyAllowLocalIP: localSupabase,
  },

  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },

  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/bel-air-property.html", destination: BEL_AIR, permanent: true },
      { source: "/fact-sheet.html", destination: `${BEL_AIR}/fact-sheet`, permanent: true },
      { source: "/properties.html", destination: "/properties", permanent: true },
      { source: "/about.html", destination: "/about", permanent: true },
      { source: "/contact.html", destination: "/contact", permanent: true },
      { source: "/privacy.html", destination: "/privacy", permanent: true },
      // Design 2 preview is retired: the client locked Design 1 on 27 Nov 2026.
      { source: "/v2/:path*", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
