"use client";

import { useEffect } from "react";
import { links } from "@/lib/links";
import { site } from "@/lib/site";

/* Last-resort page if listings can't be loaded (for example the database is unreachable). Buyers
   still get a way to reach the agent. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="section" style={{ minHeight: "70vh", display: "grid", placeItems: "center", textAlign: "center" }}>
      <div className="wrap" style={{ maxWidth: 640 }}>
        <span className="eyebrow">{site.brand}</span>
        <h1 style={{ fontSize: "clamp(2.2rem,5vw,3.4rem)" }}>
          This page is <em>taking a moment.</em>
        </h1>
        <p className="lead" style={{ margin: "0 auto 28px" }}>
          Please try again. If you&apos;re enquiring about a property, {site.agent.name} is on {site.agent.phoneDisplay}.
        </p>
        <div className="lux-actions" style={{ justifyContent: "center" }}>
          <button type="button" className="btn btn--primary" onClick={() => retry()}>
            Try again
          </button>
          <a className="btn btn--wa" href={links.wa("Hi, I'd like to ask about your listings.")} target="_blank" rel="noopener">
            WhatsApp
          </a>
          <a className="btn btn--ghost" href={links.tel}>
            Call
          </a>
        </div>
      </div>
    </section>
  );
}
