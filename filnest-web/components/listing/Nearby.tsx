"use client";

import { useEffect, useState } from "react";
import { Icon } from "../Icon";
import type { NearbyGroup } from "@/lib/types";

/** Health / Shopping / Schools / Access tabs beside the map. */
export function NearbyTabs({ groups }: { groups: NearbyGroup[] }) {
  const [tab, setTab] = useState(groups[0]?.key ?? "");
  return (
    <div>
      <div className="ntabs" role="tablist">
        {groups.map((g) => (
          <button key={g.key} type="button" role="tab" aria-selected={tab === g.key} onClick={() => setTab(g.key)}>
            <Icon name={g.icon} />
            {g.label}
          </button>
        ))}
      </div>
      {groups.map((g) => (
        <ul key={g.key} className="nlist" hidden={tab !== g.key}>
          {g.items.map((it) => (
            <li key={it.name}>
              {it.name}
              <span>{it.note}</span>
            </li>
          ))}
        </ul>
      ))}
      <p className="small-note">Travel times are approximate and depend on traffic. Please confirm during your viewing.</p>
    </div>
  );
}

/** Sticky "on this page" bar that highlights the section in view. */
export function SubNav({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState("");
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && setActive(en.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    items.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [items]);

  return (
    <nav className="subnav" aria-label="On this page" style={{ marginTop: 50 }}>
      <div className="wrap">
        {items.map(({ id, label }) => (
          <a key={id} href={`#${id}`} className={active === id ? "is-active" : undefined}>
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
