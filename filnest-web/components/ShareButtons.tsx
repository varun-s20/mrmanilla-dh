"use client";

import { useState, useSyncExternalStore } from "react";
import { Icon } from "./Icon";
import { site } from "@/lib/site";

const noop = () => () => {};

/** Facebook, Messenger, WhatsApp, Viber and copy-link buttons for the current page. */
export function ShareButtons({ title }: { title: string }) {
  // Server render uses the site URL; the browser swaps in the exact page URL after hydration.
  const pageUrl = useSyncExternalStore(noop, () => location.href.split("#")[0], () => site.url);
  const isMobile = useSyncExternalStore(noop, () => /Android|iPhone|iPad/i.test(navigator.userAgent), () => false);
  const [copied, setCopied] = useState(false);

  const u = encodeURIComponent(pageUrl);
  const t = encodeURIComponent(title);
  // Messenger: on phones use the app link; on desktop fall back to the Facebook share dialog.
  const messenger = isMobile ? `fb-messenger://share/?link=${u}` : `https://www.facebook.com/sharer/sharer.php?u=${u}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
    } catch {
      prompt("Copy this link:", pageUrl);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="share">
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener" aria-label="Share on Facebook">
        <Icon name="fb" />
      </a>
      <a href={messenger} target="_blank" rel="noopener" aria-label="Share on Messenger">
        <Icon name="msgr" />
      </a>
      <a href={`https://wa.me/?text=${t}%20${u}`} target="_blank" rel="noopener" aria-label="Share on WhatsApp">
        <Icon name="wa" />
      </a>
      <a href={`viber://forward?text=${t}%20${u}`} aria-label="Share on Viber">
        <Icon name="viber" />
      </a>
      <button type="button" onClick={copy} aria-label="Copy link">
        <Icon name={copied ? "check" : "link"} />
      </button>
    </div>
  );
}
