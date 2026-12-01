"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Icon } from "../Icon";
import { IMG } from "../Photo";
import { useLightbox } from "./Lightbox";

/** Five-photo mosaic at the top of a listing. The first photo is the page's LCP image. */
export function Mosaic({ picks }: { picks: number[] }) {
  const { open, sets } = useLightbox();
  const all = sets.all;
  return (
    <div className="mosaic">
      {picks
        .filter((i) => all[i])
        .map((i, k) => (
          <button key={i} type="button" aria-label={`Open photo: ${all[i].room}`} onClick={() => open("all", i)}>
            <Image
              src={all[i].src}
              alt={all[i].alt}
              {...IMG.concept}
              sizes={k === 0 ? "(max-width: 980px) 100vw, 45vw" : "(max-width: 980px) 50vw, 25vw"}
              loading={k === 0 ? "eager" : "lazy"}
              fetchPriority={k === 0 ? "high" : undefined}
            />
          </button>
        ))}
      <button type="button" className="btn btn--gold btn--sm mosaic__all" onClick={() => open("all", 0)}>
        <Icon name="grid" />
        All {all.length} photographs
      </button>
    </div>
  );
}

/** Room tabs + photo grid. Opens on a room when arriving from a room link (see <RoomLink>). */
export function Gallery({ rooms }: { rooms: { slug: string; label: string; count: number }[] }) {
  const { open, sets } = useLightbox();
  const [room, setRoom] = useState("");

  useEffect(() => {
    let pre = "";
    try {
      pre = sessionStorage.getItem("room") ?? "";
      sessionStorage.removeItem("room");
    } catch {
      /* storage blocked */
    }
    if (!pre && location.hash.startsWith("#room-")) pre = location.hash.slice(6);
    if (!pre || !rooms.some((r) => r.slug === pre)) return;
    const t = setTimeout(() => {
      setRoom(pre);
      document.getElementById("gallery")?.scrollIntoView();
    }, 50);
    return () => clearTimeout(t);
  }, [rooms]);

  const list = sets.all.map((x, i) => ({ ...x, i })).filter((x) => !room || x.slug === room);

  return (
    <>
      <div className="rtabs" role="tablist" aria-label="Filter photos by room">
        <button type="button" role="tab" aria-selected={room === ""} onClick={() => setRoom("")}>
          All ({sets.all.length})
        </button>
        {rooms.map((r) => (
          <button key={r.slug} type="button" role="tab" aria-selected={room === r.slug} onClick={() => setRoom(r.slug)}>
            {r.label} ({r.count})
          </button>
        ))}
      </div>
      <div className="gallery">
        {list.map((x) => (
          <button key={x.src} type="button" aria-label={`Open ${x.alt}`} onClick={() => open("all", x.i)}>
            <Image src={x.thumb} alt={x.alt} {...IMG.thumb} sizes="(max-width: 640px) 50vw, 22vw" />
            <small>{x.room}</small>
          </button>
        ))}
      </div>
    </>
  );
}

/** Real, current-condition photo of every room. */
export function AsIsGrid() {
  const { open, sets } = useLightbox();
  return (
    <div className="asis">
      {sets.asis.map((x, i) => (
        <figure key={x.src}>
          <button type="button" aria-label={`Open ${x.alt}`} onClick={() => open("asis", i)}>
            <Image src={x.thumb} alt={x.alt} {...IMG.asIs} sizes="(max-width: 640px) 50vw, 20vw" />
          </button>
          <figcaption>{x.room}</figcaption>
        </figure>
      ))}
    </div>
  );
}
