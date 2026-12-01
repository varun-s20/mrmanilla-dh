"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { submitLead } from "@/app/_actions/lead";
import { BUYER_TYPES, SELLER_TYPE, VIEWING_NOTICE_DAYS, VIEWING_TIMES } from "@/lib/leads/options";
import { links } from "@/lib/links";
import { Icon } from "./Icon";
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from "./Turnstile";

/** Must be a little over the server's minimum fill time (app/_actions/lead.ts). */
const MIN_FILL_MS = 2700;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* Viewing, enquiry and contact forms. They validate in the browser, then post to the submitLead
   Server Action, which checks everything again, saves the lead and emails the agent. Spam
   protection: a honeypot field, a minimum fill time, Cloudflare Turnstile and a rate limit. */

type Variant = "enquiry" | "contact" | "viewing";

const COPY: Record<Variant, { consent: string; submit: string; success: [string, ReactNode]; again: string; checkStroke: string }> = {
  enquiry: {
    consent: "respond to this enquiry",
    submit: "Send enquiry",
    success: ["Thank you", <>Your enquiry is with us. We&apos;ll reply shortly, usually the same day.</>],
    again: "Send another enquiry",
    checkStroke: "1.2",
  },
  contact: {
    consent: "respond to this message",
    submit: "Send message",
    success: ["Message sent", <>Thanks for getting in touch. We&apos;ll reply shortly, usually the same day.</>],
    again: "Send another message",
    checkStroke: "1.8",
  },
  viewing: {
    consent: "arrange this viewing",
    submit: "Request a viewing",
    success: ["Request received", <>We&apos;ll call or message you shortly to confirm your viewing.</>],
    again: "Request another time",
    checkStroke: "1.2",
  },
};

/** Earliest bookable viewing date (3 days ahead, local time), as yyyy-mm-dd. */
const minViewingDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + VIEWING_NOTICE_DAYS);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

type Props = {
  variant: Variant;
  /** Prefix for input ids, unique per page. */
  idPrefix: string;
  /** The listing the form is about (viewings and enquiries). */
  property: { slug?: string; shortTitle: string; address: string };
  heading: ReactNode;
  className?: string;
  submitClass?: string;
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function LeadForm({ variant, idPrefix, property, heading, className = "form-card", submitClass = "btn btn--primary btn--block" }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const startedRef = useRef(0);
  const [errors, setErrors] = useState<Set<string>>(new Set());
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState("");
  const [waText, setWaText] = useState("");
  const [pending, startTransition] = useTransition();
  const copy = COPY[variant];
  const isViewing = variant === "viewing";
  const id = (name: string) => `${idPrefix}-${name}`;

  useEffect(() => {
    startedRef.current = Date.now();
    if (dateRef.current) dateRef.current.min = minViewingDate();
  }, []);

  // Pages stay mounted (hidden) after you navigate away; don't greet a returning visitor with
  // a stale "Thank you" screen.
  useLayoutEffect(
    () => () => {
      setSent(false);
      setFailure("");
    },
    [],
  );

  const clearError = (name: string) =>
    setErrors((prev) => {
      if (!prev.has(name)) return prev;
      const next = new Set(prev);
      next.delete(name);
      return next;
    });
  const fieldClass = (name: string, full = false) =>
    `field${full ? " full" : ""}${errors.has(name) ? " field--error" : ""}`;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    setFailure("");

    const minDate = minViewingDate();
    const bad = new Set<string>();
    let first: HTMLInputElement | null = null;
    for (const el of Array.from(form.querySelectorAll<HTMLInputElement>("[required]"))) {
      let invalid = el.type === "checkbox" ? !el.checked : !el.value.trim();
      if (!invalid && el.type === "email") invalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim());
      if (!invalid && el.name === "phone") invalid = el.value.replace(/\D/g, "").length < 10;
      if (!invalid && el.type === "date") invalid = el.value < minDate;
      if (invalid) {
        bad.add(el.name);
        first ??= el;
      }
    }
    setErrors(bad);
    if (first) {
      first.focus();
      return;
    }

    const data = new FormData(form);
    data.set("variant", variant);
    data.set("page", location.origin + location.pathname); // no query string: ad links can be very long
    if (variant !== "contact" && property.slug) data.set("property", property.slug);

    startTransition(async () => {
      // A visitor using autofill can be faster than the server's bot check (2.5 s): wait it out
      // rather than have a real enquiry discarded as spam.
      const early = MIN_FILL_MS - (Date.now() - startedRef.current);
      if (early > 0) await sleep(early);
      // Time spent on the form, measured on this device (device clocks can be off).
      data.set("elapsed", String(Date.now() - startedRef.current));
      // Give the invisible spam check a moment to finish if it's still running.
      for (let i = 0; i < 20 && TURNSTILE_SITE_KEY && !turnstileRef.current?.token(); i++) await sleep(250);
      const token = turnstileRef.current?.token();
      if (token) data.set("cf-turnstile-response", token);
      try {
        const res = await submitLead(data);
        if (res.ok) {
          setWaText(res.whatsappText);
          setSent(true);
          window.gtag?.("event", "generate_lead", { form: variant });
        } else {
          setFailure(res.error);
          if (res.fields?.length) setErrors(new Set(res.fields));
        }
      } catch {
        setFailure("We couldn't reach the server. Please check your connection and try again.");
      } finally {
        turnstileRef.current?.reset(); // tokens are single-use
      }
    });
  };

  const again = () => {
    formRef.current?.reset();
    startedRef.current = Date.now();
    setErrors(new Set());
    setFailure("");
    setSent(false);
  };

  const nameField = (
    <div className={fieldClass("name")}>
      <label htmlFor={id("name")}>Full name</label>
      <input id={id("name")} name="name" autoComplete="name" required onInput={() => clearError("name")} />
      <span className="field__err">Please enter your name.</span>
    </div>
  );
  const phoneField = (
    <div className={fieldClass("phone")}>
      <label htmlFor={id("phone")}>Mobile number</label>
      <input id={id("phone")} name="phone" type="tel" autoComplete="tel" placeholder="09XX XXX XXXX" required onInput={() => clearError("phone")} />
      <span className="field__err">Please enter a valid mobile number.</span>
    </div>
  );
  const emailField = (full: boolean) => (
    <div className={fieldClass("email", full)}>
      <label htmlFor={id("email")}>Email (optional)</label>
      <input id={id("email")} name="email" type="email" autoComplete="email" onInput={() => clearError("email")} />
      <span className="field__err">Please check the email address.</span>
    </div>
  );
  const buyerField = (full: boolean) => (
    <div className={fieldClass("buyer", full)}>
      <label htmlFor={id("buyer")}>I am a</label>
      <select id={id("buyer")} name="buyer">
        {(variant === "contact" ? [...BUYER_TYPES, SELLER_TYPE] : BUYER_TYPES).map((b) => (
          <option key={b}>{b}</option>
        ))}
      </select>
    </div>
  );

  return (
    <form ref={formRef} className={`${className}${sent ? " form--sent" : ""}`} noValidate onSubmit={onSubmit} suppressHydrationWarning>
      <div className="form-body">
        {heading}
        <div className="form-grid">
          {nameField}
          {phoneField}
          {isViewing ? (
            <>
              <div className={fieldClass("date")}>
                <label htmlFor={id("date")}>Preferred date</label>
                <input ref={dateRef} id={id("date")} name="date" type="date" required onInput={() => clearError("date")} />
                <span className="field__err">Please pick a date at least 3 days ahead.</span>
              </div>
              <div className={fieldClass("time")}>
                <label htmlFor={id("time")}>Preferred time</label>
                <select id={id("time")} name="time" required defaultValue="" onInput={() => clearError("time")}>
                  <option value="">Choose a time</option>
                  {VIEWING_TIMES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <span className="field__err">Please choose a time.</span>
              </div>
              {emailField(false)}
              {buyerField(false)}
              <div className="field full">
                <label htmlFor={id("msg")}>Anything we should know? (optional)</label>
                <textarea id={id("msg")} name="message" maxLength={2000} placeholder="Number of people attending, questions about the property…" />
              </div>
            </>
          ) : (
            <>
              {emailField(true)}
              {buyerField(true)}
              {variant === "contact" ? (
                <div className={fieldClass("message", true)}>
                  <label htmlFor={id("msg")}>Message</label>
                  <textarea id={id("msg")} name="message" maxLength={2000} required onInput={() => clearError("message")} />
                  <span className="field__err">Please add a short message.</span>
                </div>
              ) : (
                <div className="field full">
                  <label htmlFor={id("msg")}>Message</label>
                  <textarea id={id("msg")} name="message" maxLength={2000} placeholder="I'd like the complete property details…" />
                </div>
              )}
            </>
          )}
        </div>
        <div className="hp" aria-hidden="true">
          <label>
            Leave this empty
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <label className="consent">
          <input type="checkbox" name="consent" required />
          <span>
            I agree that my details may be used to {copy.consent}, in line with the <Link href="/privacy">privacy policy</Link> and the Data Privacy Act of 2012.
          </span>
        </label>
        <Turnstile ref={turnstileRef} />
        {failure && (
          <p className="form-error" role="alert">
            {failure}{" "}
            <a href={links.wa(`Hi, I'm interested in the ${property.shortTitle} (${property.address}).`)} target="_blank" rel="noopener">
              Or message us on WhatsApp
            </a>
          </p>
        )}
        <div className="form-actions" style={variant === "contact" ? { marginTop: 16 } : undefined}>
          <button className={submitClass} type="submit" disabled={pending} aria-busy={pending}>
            <span>{pending ? "Sending…" : copy.submit}</span>
          </button>
        </div>
      </div>
      <div className="form-success" role="status">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={copy.checkStroke}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        </svg>
        <h3>{copy.success[0]}</h3>
        <p style={{ color: "var(--muted)" }}>{copy.success[1]}</p>
        {waText && (
          <p className="form-success__wa">
            <a className="btn btn--wa btn--sm" href={links.wa(waText)} target="_blank" rel="noopener">
              <Icon name="wa" />
              Prefer WhatsApp? Message us
            </a>
          </p>
        )}
        <button type="button" className="btn btn--ghost btn--sm" onClick={again}>
          {copy.again}
        </button>
      </div>
    </form>
  );
}
