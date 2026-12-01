"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

/* Cloudflare Turnstile, the invisible spam check. It only shows a checkbox to visitors it isn't
   sure about. The token is posted with the form as "cf-turnstile-response" and checked on the
   server (lib/turnstile.ts). Without NEXT_PUBLIC_TURNSTILE_SITE_KEY nothing renders. */

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type Widget = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
  getResponse: (id: string) => string | undefined;
};

declare global {
  interface Window {
    turnstile?: Widget;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<Widget> | null = null;

function loadTurnstile(): Promise<Widget> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<Widget>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile failed to start")));
    s.onerror = () => {
      loading = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export type TurnstileHandle = {
  /** Current token, or "" while the check is still running. */
  token: () => string;
  /** Tokens are single-use: get a fresh one after each submission. */
  reset: () => void;
};

export function Turnstile({ ref, action = "lead" }: { ref?: Ref<TurnstileHandle>; action?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);

  useImperativeHandle(ref, () => ({
    token: () => (id.current && window.turnstile?.getResponse(id.current)) || "",
    reset: () => {
      if (id.current) window.turnstile?.reset(id.current);
    },
  }));

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !box.current) return;
    let cancelled = false;
    const el = box.current;
    loadTurnstile()
      .then((t) => {
        if (cancelled) return;
        id.current = t.render(el, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          appearance: "interaction-only",
          size: "flexible",
          theme: "light",
          "refresh-expired": "auto",
        });
      })
      .catch((err) => console.warn(err));
    return () => {
      cancelled = true;
      if (id.current) window.turnstile?.remove(id.current);
      id.current = null;
    };
  }, [action]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className="turnstile" />;
}
