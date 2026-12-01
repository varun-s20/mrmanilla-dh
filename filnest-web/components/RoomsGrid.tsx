import Image from "next/image";
import { IMG } from "./Photo";
import { RoomLink } from "./RoomLink";
import { listingUrl } from "@/lib/format";
import type { Listing } from "@/lib/types";

/* Bento layout: some tiles span two columns or rows. Large tiles use the full image. */
const tileClass = (i: number) =>
  i === 0 || i === 6 ? " room--wide" : i === 1 || i === 7 ? " room--tall" : i === 10 ? " room--long" : "";

export function RoomsGrid({ listing }: { listing: Listing }) {
  const url = `${listingUrl(listing)}#gallery`;
  return (
    <div className="rooms reveal">
      {listing.rooms.map((r, i) => {
        const big = tileClass(i) !== "";
        const photo = r.photos[r.cover ?? 0];
        return (
          <RoomLink key={r.slug} className={`room${tileClass(i)}`} href={url} room={r.slug}>
            <Image
              src={big ? photo.src : photo.thumb}
              alt={listing.conceptGallery ? `${r.label} renovation concept — ${listing.area}` : `${r.label} — ${listing.area}`}
              {...(big ? IMG.concept : IMG.thumb)}
              sizes={big ? "(max-width: 640px) 100vw, 50vw" : "(max-width: 640px) 50vw, 25vw"}
            />
            <span className="room__label">
              <b>{r.label}</b>
              <small>{r.photos.length} photos</small>
            </span>
          </RoomLink>
        );
      })}
    </div>
  );
}

/** "Today & Tomorrow": the real as-is photo beside a renovation concept. */
export function Compare({ listing }: { listing: Listing }) {
  const url = `${listingUrl(listing)}#gallery`;
  return (
    <div className="compare reveal">
      {listing.compare.map(({ room, photo }) => {
        const r = listing.rooms.find((x) => x.slug === room);
        const concept = r?.photos[photo];
        if (!r?.asIs || !concept) return null;
        return (
          <div className="compare__item" key={room}>
            <div className="compare__pair">
              <figure>
                <Image src={r.asIs.src} alt={r.asIs.alt} {...IMG.asIs} sizes="(max-width: 640px) 45vw, 15vw" />
                <figcaption><span className="tag">Today</span></figcaption>
              </figure>
              <figure>
                <Image src={concept.thumb} alt={`${r.label} renovation concept`} {...IMG.thumb} sizes="(max-width: 640px) 55vw, 18vw" />
                <figcaption><span className="tag tag--gold">Concept</span></figcaption>
              </figure>
            </div>
            <div className="compare__body">
              <b>{r.label}</b>
              <RoomLink href={url} room={room}>
                View {r.photos.length}
              </RoomLink>
            </div>
          </div>
        );
      })}
    </div>
  );
}
