"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "./Icon";
import { links } from "@/lib/links";
import { site } from "@/lib/site";

export type BuyMenuItem = { url: string; image: string; shortTitle: string; meta: string };

type Props = {
  forSale: BuyMenuItem[];
  featuredUrl: string;
};

const subscribeScroll = (cb: () => void) => {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
};

export function Header(props: Props) {
  const pathname = usePathname();
  return <HeaderView {...props} pathname={pathname} />;
}

/** Rendered as-is (pathname = null) while the pathname is unknown during prerendering. */
export function HeaderView({ forSale, featuredUrl, pathname }: Props & { pathname: string | null }) {
  // On the homepage the header floats transparently over the hero until you scroll.
  const overlay = pathname === "/";
  const scrolled = useSyncExternalStore(subscribeScroll, () => window.scrollY > 40, () => false);

  // Menus remember which page they were opened on, so they close by themselves on navigation.
  const [navOpenOn, setNavOpenOn] = useState<string | null>(null);
  const [dropOpenOn, setDropOpenOn] = useState<string | null>(null);
  const navOpen = navOpenOn !== null && navOpenOn === pathname;
  const dropOpen = dropOpenOn !== null && dropOpenOn === pathname;
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!dropRef.current?.contains(e.target as Node)) setDropOpenOn(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDropOpenOn(null);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [dropOpen]);

  const here = pathname ?? "";
  const navLink = (href: string, label: string) => (
    <Link href={href} aria-current={here === href ? "page" : undefined}>
      {label}
    </Link>
  );
  const current = pathname ?? "";

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`header${overlay ? " header--overlay" : ""}${scrolled ? " is-scrolled" : ""}`}>
        <div className="wrap">
          <Link className="logo" href="/" aria-label={`${site.brand} home`}>
            <Image src={site.logo.src} alt={`${site.brand} logo`} width={46} height={42} loading="eager" />
            <span className="logo__text">
              <span className="logo__name">{site.brand}</span>
              <span className="logo__sub">Private property · Philippines</span>
            </span>
          </Link>
          <nav
            className={`nav${navOpen ? " is-open" : ""}`}
            id="nav"
            aria-label="Main"
            onClick={(e) => {
              // Links that only change the query (Buy → Lots) keep the pathname, so close explicitly.
              if ((e.target as HTMLElement).closest("a")) {
                setNavOpenOn(null);
                setDropOpenOn(null);
              }
            }}
          >
            {navLink("/", "Home")}
            <div className="nav__drop" data-open={dropOpen} ref={dropRef}>
              <button
                type="button"
                aria-expanded={dropOpen}
                aria-haspopup="true"
                onClick={() => setDropOpenOn(dropOpen ? null : current)}
              >
                Buy <Icon name="chev" />
              </button>
              <div className="nav__menu">
                {forSale.map((p) => (
                  <Link key={p.url} href={p.url}>
                    <Image src={p.image} alt="" width={70} height={52} sizes="70px" />
                    <span>
                      <b>{p.shortTitle}</b>
                      <small>{p.meta}</small>
                    </span>
                    <span className="tag tag--line">For sale</span>
                  </Link>
                ))}
                <hr />
                <Link href="/properties?type=House+%26+Lot">
                  <span><b>Houses &amp; Lots</b><small>Family homes and redevelopment sites</small></span>
                </Link>
                <Link href="/properties?type=Lot">
                  <span><b>Lots</b><small>Land for building your own</small></span>
                </Link>
                <Link href="/properties?type=Condominium">
                  <span><b>Condominiums</b><small>Upcoming listings</small></span>
                </Link>
                <Link href="/properties">
                  <span><b>View all properties</b><small>{forSale.length} for sale · more coming soon</small></span>
                </Link>
              </div>
            </div>
            {navLink("/properties", "Properties")}
            {navLink(featuredUrl, "The Residence")}
            {navLink("/about", "About")}
            {navLink("/contact", "Contact")}
          </nav>
          <div className="header__cta">
            <a className="btn btn--ghost btn--sm" href={links.tel}>
              <Icon name="phone" />
              {site.agent.phoneDisplay}
            </a>
            <Link className="btn btn--primary btn--sm" href={`${featuredUrl}#viewing`}>
              Private viewing
            </Link>
            <button
              className="burger"
              type="button"
              aria-label="Open menu"
              aria-controls="nav"
              aria-expanded={navOpen}
              onClick={() => setNavOpenOn(navOpen ? null : current)}
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
