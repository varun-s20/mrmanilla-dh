"use client";

import { useState, useTransition } from "react";
import type { PropertyStatus } from "@/lib/db/types";
import { setPropertyStatus } from "../../_actions/properties";

/** One-click "Mark as sold" / "Back on sale" / "Publish" from the listings table. */
export function StatusButtons({ id, status }: { id: string; status: PropertyStatus }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const change = (next: PropertyStatus, ask?: string) => {
    if (ask && !confirm(ask)) return;
    setError("");
    start(async () => {
      const r = await setPropertyStatus(id, next);
      if (!r.ok) setError(r.error);
    });
  };

  return (
    <>
      {status === "for-sale" && (
        <button type="button" className="a-btn a-btn--sm" disabled={pending} onClick={() => change("sold", "Mark this listing as sold? The website will show it as Sold straight away.")}>
          {pending ? "Saving…" : "Mark as sold"}
        </button>
      )}
      {status === "sold" && (
        <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={pending} onClick={() => change("for-sale", "Put this listing back on sale?")}>
          {pending ? "Saving…" : "Back on sale"}
        </button>
      )}
      {status === "draft" && (
        <button type="button" className="a-btn a-btn--gold a-btn--sm" disabled={pending} onClick={() => change("for-sale", "Publish this listing on the website?")}>
          {pending ? "Publishing…" : "Publish"}
        </button>
      )}
      {error && (
        <span className="a-field__err" role="alert" style={{ flexBasis: "100%" }}>
          {error}
        </span>
      )}
    </>
  );
}
