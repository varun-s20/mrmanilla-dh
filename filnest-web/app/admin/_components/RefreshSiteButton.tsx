"use client";

import { useState, useTransition } from "react";
import { refreshSite } from "../_actions/properties";

/** Clears the cached listing pages, e.g. after editing a row directly in Supabase. */
export function RefreshSiteButton() {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="a-btn a-btn--ghost"
      disabled={pending}
      title="Use this after editing data directly in Supabase. Changes made here update the site automatically."
      onClick={() =>
        start(async () => {
          const r = await refreshSite();
          setDone(r.ok);
        })
      }
    >
      {pending ? "Refreshing…" : done ? "Live site refreshed ✓" : "Refresh the live site"}
    </button>
  );
}
