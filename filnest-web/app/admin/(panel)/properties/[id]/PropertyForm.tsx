"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/auth";
import type { PropertyRow } from "@/lib/db/types";
import { NEARBY_GROUPS } from "@/lib/nearby";
import { deleteProperty, saveProperty } from "../../../_actions/properties";
import { useFormAction } from "../../../_components/useFormAction";

type ListFields = "crumbs" | "pitch" | "features" | "highlights" | "location_highlights" | "stats" | "nearby";
export type PropertyFormValues = Omit<PropertyRow, ListFields> & Record<Exclude<ListFields, "nearby">, string> & { nearby: Record<string, string> };

const php = new Intl.NumberFormat("en-US");

type FieldProps = { name: string; label: string; hint?: ReactNode; children: ReactNode; wide?: boolean; errors: Record<string, string> };

/** One labelled input with its hint or error message. */
function Field({ name, label, hint, children, wide, errors }: FieldProps) {
  const error = errors[name];
  return (
    <div className={`a-field${error ? " a-field--error" : ""}${wide ? " span-2" : ""}`}>
      <label htmlFor={name}>{label}</label>
      {children}
      {error ? <span className="a-field__err">{error}</span> : hint ? <small className="a-muted">{hint}</small> : null}
    </div>
  );
}

export function PropertyForm({ values: v }: { values: PropertyFormValues }) {
  const [state, onSubmit, pending] = useFormAction<ActionResult | null>(saveProperty.bind(null, v.id), null);
  const [deleting, startDelete] = useTransition();
  const [status, setStatus] = useState(v.status);
  const fieldErrors = state && !state.ok ? (state.fields ?? {}) : {};
  const live = v.status === "for-sale" || v.status === "sold";

  const text = (name: keyof PropertyFormValues, max = 200, placeholder?: string) => (
    <input id={name} name={name} defaultValue={String(v[name] ?? "")} maxLength={max} placeholder={placeholder} />
  );
  const area = (name: string, value: string, opts: { tall?: boolean; placeholder?: string } = {}) => (
    <textarea id={name} name={name} defaultValue={value} className={opts.tall ? "tall" : undefined} placeholder={opts.placeholder} />
  );
  const check = (name: keyof PropertyFormValues, label: ReactNode) => (
    <label className="a-check">
      <input type="checkbox" name={name} defaultChecked={Boolean(v[name])} />
      <span>{label}</span>
    </label>
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="a-form-layout">
        <div>
          {state && !state.ok && (
            <p className="a-flash a-flash--error" role="alert">
              {state.error}
            </p>
          )}
          {state?.ok && (
            <p className="a-flash a-flash--ok" role="status">
              {state.message}
            </p>
          )}

          <fieldset className="a-section a-card">
            <legend>Headline</legend>
            <div className="a-grid">
              <Field errors={fieldErrors} name="short_title" label="Short title" hint="Cards, menus and the browser tab.">
                {text("short_title", 120)}
              </Field>
              <Field errors={fieldErrors} name="type" label="Type">
                <select id="type" name="type" defaultValue={v.type}>
                  <option>House &amp; Lot</option>
                  <option>Lot</option>
                  <option>Condominium</option>
                </select>
              </Field>
              <Field errors={fieldErrors} name="title" label="Full title" hint="Main heading on cards and the fact sheet." wide>
                {text("title", 160)}
              </Field>
              <Field errors={fieldErrors} name="headline" label="Page heading, line 1">
                {text("headline", 80, "A Rare Family Home")}
              </Field>
              <Field errors={fieldErrors} name="headline_em" label="Page heading, line 2 (italic)">
                {text("headline_em", 80, "& Prime Investment.")}
              </Field>
            </div>
          </fieldset>

          <fieldset className="a-section a-card">
            <legend>Location</legend>
            <div className="a-grid">
              <Field errors={fieldErrors} name="address" label="Street address" wide>
                {text("address", 200, "34 Comet St., Bel-Air II, Makati City")}
              </Field>
              <Field errors={fieldErrors} name="area" label="Area" hint="Shown under the title, e.g. Bel-Air II, Makati.">
                {text("area", 120)}
              </Field>
              <Field errors={fieldErrors} name="city" label="City">
                {text("city", 120, "Makati City")}
              </Field>
              <Field errors={fieldErrors} name="map_query" label="Map search" hint="What to search on Google Maps. Leave blank to use the address.">
                {text("map_query", 200)}
              </Field>
              <Field errors={fieldErrors} name="crumbs" label="Breadcrumb" hint="One per line, e.g. Makati, then Bel-Air II.">
                {area("crumbs", v.crumbs)}
              </Field>
            </div>
          </fieldset>

          <fieldset className="a-section a-card">
            <legend>Terms of sale</legend>
            <div className="a-grid">
              <Field errors={fieldErrors} name="reservation_fee" label="Reservation fee" hint="Blank hides it.">
                <div className="a-prefix">
                  <span>₱</span>
                  <input id="reservation_fee" name="reservation_fee" inputMode="numeric" defaultValue={v.reservation_fee ? php.format(v.reservation_fee) : ""} />
                </div>
              </Field>
              <Field errors={fieldErrors} name="payment" label="Payment">
                {text("payment", 120, "Cash purchase only")}
              </Field>
              <Field errors={fieldErrors} name="negotiation" label="Offers">
                {text("negotiation", 120, "Letter of Intent")}
              </Field>
              <Field errors={fieldErrors} name="title_status" label="Title">
                {text("title_status", 120, "Clean title")}
              </Field>
              <Field errors={fieldErrors} name="turnover" label="Turnover">
                {text("turnover", 120, "Within 1 month")}
              </Field>
              <Field errors={fieldErrors} name="viewing_notice" label="Viewing notice">
                {text("viewing_notice", 200)}
              </Field>
            </div>
            {check("accepts_loi", <>Show the &ldquo;Submit your Letter of Intent, now!&rdquo; button</>)}
          </fieldset>

          <fieldset className="a-section a-card">
            <legend>Property facts</legend>
            <div className="a-grid a-grid--3">
              <Field errors={fieldErrors} name="lot_area" label="Lot area (sqm)">
                <input id="lot_area" name="lot_area" inputMode="decimal" defaultValue={v.lot_area ?? ""} />
              </Field>
              <Field errors={fieldErrors} name="floor_area" label="Floor area (sqm)" hint="Blank shows “On request”.">
                <input id="floor_area" name="floor_area" inputMode="decimal" defaultValue={v.floor_area ?? ""} />
              </Field>
              <Field errors={fieldErrors} name="orientation" label="Orientation">
                {text("orientation", 120, "East-facing end lot")}
              </Field>
              <Field errors={fieldErrors} name="bedrooms" label="Bedrooms">
                <input id="bedrooms" name="bedrooms" inputMode="numeric" defaultValue={v.bedrooms ?? ""} />
              </Field>
              <Field errors={fieldErrors} name="bathrooms" label="Bathrooms">
                <input id="bathrooms" name="bathrooms" inputMode="numeric" defaultValue={v.bathrooms ?? ""} />
              </Field>
              <Field errors={fieldErrors} name="parking" label="Parking spaces">
                <input id="parking" name="parking" inputMode="numeric" defaultValue={v.parking} />
              </Field>
              <Field errors={fieldErrors} name="homes_count" label="Number of homes">
                <input id="homes_count" name="homes_count" inputMode="numeric" defaultValue={v.homes_count} />
              </Field>
              <Field errors={fieldErrors} name="homes" label="Homes">
                {text("homes", 120, "Main house + guest house")}
              </Field>
              <Field errors={fieldErrors} name="utilities" label="Utilities">
                {text("utilities", 120, "Separate water & electric")}
              </Field>
            </div>
            {check("pool", "Private swimming pool")}
          </fieldset>

          <fieldset className="a-section a-card">
            <legend>Description</legend>
            <Field errors={fieldErrors} name="summary" label="One-line summary" hint="On the listing card and in search results.">
              {area("summary", v.summary)}
            </Field>
            <Field errors={fieldErrors} name="lede" label="Opening paragraph" hint="Large text at the start of “The residence”.">
              {area("lede", v.lede)}
            </Field>
            <Field errors={fieldErrors} name="description" label="Description">
              {area("description", v.description, { tall: true })}
            </Field>
            <Field errors={fieldErrors} name="note" label="Property note" hint="The boxed note, e.g. sold in its current condition.">
              {area("note", v.note)}
            </Field>
            <div className="a-grid">
              <Field errors={fieldErrors} name="features" label="Features & amenities" hint="One per line.">
                {area("features", v.features, { tall: true })}
              </Field>
              <Field errors={fieldErrors} name="stats" label="Key figures" hint="One per line: value | label, e.g. 502 sqm | Lot area.">
                {area("stats", v.stats, { tall: true })}
              </Field>
              <Field errors={fieldErrors} name="highlights" label="Fact sheet highlights" hint="One per line (up to 8).">
                {area("highlights", v.highlights)}
              </Field>
              <Field errors={fieldErrors} name="location_highlights" label="Fact sheet location lines" hint="One per line.">
                {area("location_highlights", v.location_highlights)}
              </Field>
            </div>
            {check("concept_gallery", "Gallery photos are renovation concepts (adds the concept notes beside the real “as it is today” photos)")}
          </fieldset>

          <fieldset className="a-section a-card">
            <legend>Nearby places</legend>
            <p className="a-hint">One place per line: name | distance, e.g. Makati Medical Center | Walking distance.</p>
            <div className="a-grid">
              {NEARBY_GROUPS.map((g) => (
                <Field errors={fieldErrors} key={g.key} name={`nearby_${g.key}`} label={g.label}>
                  {area(`nearby_${g.key}`, v.nearby[g.key] ?? "")}
                </Field>
              ))}
            </div>
          </fieldset>

          <fieldset className="a-section a-card">
            <legend>Search & sharing</legend>
            <p className="a-hint">Optional. Blank fields are filled from the title, area and summary.</p>
            <div className="a-grid">
              <Field errors={fieldErrors} name="slug" label="Web address" hint={<>filnest.com/properties/<b>{v.slug}</b>. Changing it breaks links already shared.</>} wide>
                {text("slug", 100)}
              </Field>
              <Field errors={fieldErrors} name="seo_title" label="Search result title">
                {text("seo_title", 120)}
              </Field>
              <Field errors={fieldErrors} name="og_title" label="Share preview title">
                {text("og_title", 120)}
              </Field>
              <Field errors={fieldErrors} name="seo_description" label="Search result description">
                {area("seo_description", v.seo_description)}
              </Field>
              <Field errors={fieldErrors} name="og_description" label="Share preview description">
                {area("og_description", v.og_description)}
              </Field>
              <Field errors={fieldErrors} name="og_image" label="Share image" hint="Path or URL of a 1200 × 630 image. Blank uses the listing's card photo.">
                {text("og_image", 300)}
              </Field>
              <Field errors={fieldErrors} name="placeholder_image" label="“Coming soon” card image" hint="Only for coming-soon cards without photos.">
                {text("placeholder_image", 300)}
              </Field>
            </div>
          </fieldset>
        </div>

        <aside className="a-sticky">
          <div className="a-card">
            <h2>Price &amp; status</h2>
            <div className={`a-field${fieldErrors.price ? " a-field--error" : ""}`}>
              <label htmlFor="price">Asking price</label>
              <div className="a-prefix">
                <span>₱</span>
                <input id="price" name="price" inputMode="numeric" defaultValue={v.price ? php.format(v.price) : ""} placeholder="Price on request" />
              </div>
              {fieldErrors.price ? <span className="a-field__err">{fieldErrors.price}</span> : <small className="a-muted">Blank shows “Price on request”.</small>}
            </div>
            <div className="a-field">
              <label htmlFor="pitch">Sales lines beside the price</label>
              <textarea id="pitch" name="pitch" defaultValue={v.pitch} placeholder={"Price to sell fast!\nLowest price in Bel-Air Subdivision!"} />
              <small className="a-muted">One per line.</small>
            </div>
            <div className={`a-field${fieldErrors.status ? " a-field--error" : ""}`}>
              <label htmlFor="status">Status</label>
              <select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                <option value="draft">Draft (hidden)</option>
                <option value="coming-soon">Coming soon (card only)</option>
                <option value="for-sale">For sale</option>
                <option value="sold">Sold</option>
              </select>
              {fieldErrors.status && <span className="a-field__err">{fieldErrors.status}</span>}
            </div>
            {check("featured", "Feature on the homepage")}
            <button className="a-btn a-btn--gold a-btn--block" type="submit" disabled={pending}>
              {pending ? "Saving…" : status !== v.status && (status === "for-sale" || status === "sold") && !live ? "Save and publish" : "Save changes"}
            </button>
            {live && (
              <a className="a-btn a-btn--ghost a-btn--block" href={`/properties/${v.slug}`} target="_blank" rel="noopener" style={{ marginTop: 8 }}>
                View on the website ↗
              </a>
            )}
          </div>

          <div className="a-card a-danger">
            <h3>Delete listing</h3>
            <p className="a-muted" style={{ fontSize: ".85rem" }}>
              Removes the listing, its rooms and all its photos. Leads about it are kept. This can&apos;t be undone. To take a sold home off the market, set
              the status to Sold instead.
            </p>
            <button
              type="button"
              className="a-btn a-btn--danger a-btn--sm"
              disabled={deleting}
              onClick={() => {
                if (!confirm(`Delete “${v.short_title}” and all of its photos? This can't be undone.`)) return;
                startDelete(async () => {
                  const r = await deleteProperty(v.id);
                  if (r && !r.ok) alert(r.error);
                });
              }}
            >
              {deleting ? "Deleting…" : "Delete listing"}
            </button>
          </div>
        </aside>
      </div>
    </form>
  );
}
