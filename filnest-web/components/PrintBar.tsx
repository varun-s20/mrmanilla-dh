"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Back link + print button. Opens the print dialog by itself when the URL has ?print=1. */
export function PrintBar({ backHref }: { backHref: string }) {
  useEffect(() => {
    if (!/[?&]print=1/.test(location.search)) return;
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="fs-bar">
      <Link className="btn btn--ghost btn--sm" href={backHref}>
        ← Back to the listing
      </Link>
      <button className="btn btn--primary btn--sm" type="button" onClick={() => window.print()}>
        Download / Print PDF
      </button>
    </div>
  );
}
