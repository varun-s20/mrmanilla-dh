"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PropertyCard } from "./PropertyCard";
import type { CardData } from "@/lib/cards";
import { links } from "@/lib/links";

type Props = { cards: CardData[] };

/** Reads ?type= from the URL (e.g. links in the Buy menu). Wrap in <Suspense>. */
export function PropertyBrowser({ cards }: Props) {
  const type = useSearchParams().get("type") ?? "";
  // Remount when the URL's type changes so the filter picks it up.
  return <PropertyBrowserView key={type} cards={cards} initialType={type} />;
}

/** Filter bar + grid. Also used as the prerendered fallback (no filter applied). */
export function PropertyBrowserView({ cards, initialType = "" }: Props & { initialType?: string }) {
  const [type, setType] = useState(initialType);
  const [status, setStatus] = useState("");

  let list = cards;
  if (type) list = list.filter((c) => c.type === type);
  if (status) list = list.filter((c) => c.status === status);
  const unfiltered = !type && !status;

  return (
    <>
      <form className="filters" onSubmit={(e) => e.preventDefault()} aria-label="Filter properties">
        <div className="field">
          <label htmlFor="f-type">Property type</label>
          <select id="f-type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            <option>House &amp; Lot</option>
            <option>Lot</option>
            <option>Condominium</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-status">Status</label>
          <select id="f-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="for-sale">For sale</option>
            <option value="coming-soon">Coming soon</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-city">City</label>
          <select id="f-city" defaultValue="All cities">
            <option>All cities</option>
            <option>Makati City</option>
          </select>
        </div>
      </form>
      <div className="grid grid--3">
        {list.length ? (
          list.map((c) => <PropertyCard key={c.id} card={c} featured={unfiltered && c.status !== "coming-soon" && c.featured} />)
        ) : (
          <p className="lead">
            No listings match yet —{" "}
            <a href={links.wa("Hi, I'm looking for a property. Can you let me know when something matches?")} target="_blank" rel="noopener">
              tell us what you&apos;re looking for
            </a>{" "}
            and we&apos;ll message you first.
          </p>
        )}
      </div>
    </>
  );
}
