"use client";

import Image from "next/image";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../Icon";
import { IMG } from "../Photo";

export type LbItem = { src: string; thumb: string; alt: string; caption: string; room: string; slug: string; asIs?: string };
type SetName = "all" | "asis";
type Ctx = { open: (set: SetName, index: number) => void; sets: Record<SetName, LbItem[]> };

const LightboxContext = createContext<Ctx | null>(null);

export function useLightbox() {
  const ctx = useContext(LightboxContext);
  if (!ctx) throw new Error("useLightbox must be used inside <LightboxProvider>");
  return ctx;
}

/** Full-screen photo viewer for one listing. Wrap the listing page with it. */
export function LightboxProvider({ all, asis, children }: { all: LbItem[]; asis: LbItem[]; children: ReactNode }) {
  const [state, setState] = useState<{ set: SetName; i: number } | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const sets = { all, asis };

  const open = useCallback((set: SetName, index: number) => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    setState({ set, i: index });
  }, []);
  const close = useCallback(() => {
    setState(null);
    lastFocus.current?.focus();
  }, []);

  // Close when the page is hidden by client navigation, so it doesn't reopen on return.
  useLayoutEffect(() => () => setState(null), []);

  return (
    <LightboxContext.Provider value={{ open, sets }}>
      {children}
      {state && createPortal(<Viewer items={sets[state.set]} start={state.i} onClose={close} />, document.body)}
    </LightboxContext.Provider>
  );
}

function Viewer({ items, start, onClose }: { items: LbItem[]; start: number; onClose: () => void }) {
  const [cur, setCur] = useState(start);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const n = items.length;
  const go = useCallback((i: number) => setCur(((i % n) + n) % n), [n]);
  const x = items[cur];

  // Lock page scroll and move focus into the dialog while it's open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Keep the active thumbnail in view and warm up the neighbours.
  useEffect(() => {
    thumbsRef.current?.children[cur]?.scrollIntoView({ block: "nearest", inline: "center" });
    [items[cur + 1], items[cur - 1]].forEach((nb) => {
      if (nb) new window.Image().src = nb.src;
    });
  }, [cur, items]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(cur + 1);
      if (e.key === "ArrowLeft") go(cur - 1);
      if (e.key === "Tab" && rootRef.current) {
        const f = Array.from(rootRef.current.querySelectorAll<HTMLButtonElement>("button")).filter((b) => b.offsetParent);
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [cur, go, onClose]);

  return (
    <div
      ref={rootRef}
      className="lb"
      aria-hidden="false"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t === e.currentTarget || t.classList.contains("lb__stage")) onClose();
      }}
    >
      <div className="lb__top">
        <div>
          <b>{x.room}</b>
          <small>
            {cur + 1} / {n}
          </small>
        </div>
        <button ref={closeRef} className="lb__close" type="button" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div
        className="lb__stage"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const d = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(d) > 45) go(cur + (d < 0 ? 1 : -1));
          touchX.current = null;
        }}
      >
        <button className="lb__btn lb__prev" type="button" aria-label="Previous photo" onClick={() => go(cur - 1)}>
          <Icon name="left" />
        </button>
        {/* Plain <img>: full-size files are small and the neighbours are preloaded by URL. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={x.src} alt={x.alt} />
        <button className="lb__btn lb__next" type="button" aria-label="Next photo" onClick={() => go(cur + 1)}>
          <Icon name="right" />
        </button>
        <figure className="lb__asis" hidden={!x.asIs}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {x.asIs && <img src={x.asIs} alt={`${x.room} as it stands today`} />}
          <span>As it stands today</span>
        </figure>
      </div>
      <div className="lb__cap">{x.caption}</div>
      <div className="lb__thumbs" ref={thumbsRef}>
        {items.map((it, k) => (
          <button key={it.src} type="button" aria-label={`Photo ${k + 1}`} aria-current={k === cur} onClick={() => go(k)}>
            <Image src={it.thumb} alt="" {...IMG.thumb} sizes="70px" />
          </button>
        ))}
      </div>
    </div>
  );
}
