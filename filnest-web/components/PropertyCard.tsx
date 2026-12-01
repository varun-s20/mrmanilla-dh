import Image from "next/image";
import Link from "next/link";
import { Icon } from "./Icon";
import { IMG, Photo } from "./Photo";
import type { CardData } from "@/lib/cards";
import { links } from "@/lib/links";

const GRID_SIZES = "(max-width: 640px) 100vw, (max-width: 980px) 50vw, 33vw";

/** Zameen-style listing card. Pure (no hooks), so it renders on the server or in a client grid. */
export function PropertyCard({ card, featured = false }: { card: CardData; featured?: boolean }) {
  if (card.status === "coming-soon") {
    return (
      <div className="pcard pcard--soon" data-type={card.type}>
        <div className="pcard__img">
          <Photo src={card.image} alt={`Upcoming ${card.type} listing`} {...IMG.stock} sizes={GRID_SIZES} />
          <span className="tag">{card.type}</span>
        </div>
        <div className="pcard__body">
          <div className="pcard__price">Coming soon</div>
          <p className="pcard__title">{card.shortTitle}</p>
          <div className="pcard__loc">
            <Icon name="pin" />
            Get notified when it&apos;s listed
          </div>
          <div className="pcard__facts">
            <a href={links.wa("Hi, please notify me when your next property listing goes live.")} target="_blank" rel="noopener">
              Notify me on WhatsApp →
            </a>
          </div>
        </div>
      </div>
    );
  }

  const { facts } = card;
  return (
    <article className={`pcard${featured ? " pcard--featured" : ""}`} data-type={card.type}>
      <Link className="pcard__img" href={card.url}>
        <Image
          src={featured ? card.imageLarge : card.image}
          alt={`${card.shortTitle} — ${card.area}`}
          {...(featured ? IMG.concept : IMG.thumb)}
          sizes={featured ? "(max-width: 980px) 100vw, 60vw" : GRID_SIZES}
        />
        <span className="tag">{card.status === "sold" ? "Sold" : "For sale"}</span>
        <span className="pcard__count">
          <Icon name="camera" />
          {card.photoCount}
        </span>
      </Link>
      <div className="pcard__wrap" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <Link className="pcard__body" href={card.url} style={{ textDecoration: "none", color: "inherit" }}>
          <span className="eyebrow" style={{ margin: 0 }}>
            {card.type}
          </span>
          <div className="pcard__price">{card.price}</div>
          <p className="pcard__title">{card.title}</p>
          <div className="pcard__loc">
            <Icon name="pin" />
            {card.address}
          </div>
          {featured && <p style={{ color: "var(--muted)", fontSize: ".92rem", margin: "4px 0 0" }}>{card.summary}</p>}
          <div className="pcard__facts">
            {facts.lot && <span><Icon name="area" />{facts.lot}</span>}
            {facts.homes && <span><Icon name="homes" />{facts.homes}</span>}
            {facts.parking && <span><Icon name="car" />{facts.parking}</span>}
            {facts.pool && <span><Icon name="pool" />Pool</span>}
          </div>
        </Link>
        <div className="pcard__actions">
          {featured && (
            <Link className="btn btn--primary btn--sm" href={card.url}>
              View the residence
            </Link>
          )}
          <a className="btn btn--ghost btn--sm" href={card.waLink} target="_blank" rel="noopener">
            <Icon name="wa" />
            WhatsApp
          </a>
          {!featured && (
            <a className="btn btn--ghost btn--sm" href={links.tel}>
              <Icon name="phone" />
              Call
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
