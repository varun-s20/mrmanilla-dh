"use client";

import type { ActionResult } from "@/lib/auth";
import { createProperty } from "../../../_actions/properties";
import { useFormAction } from "../../../_components/useFormAction";

export function NewPropertyForm() {
  const [state, onSubmit, pending] = useFormAction<ActionResult | null>(createProperty, null);
  const err = (k: string) => (state && !state.ok ? state.fields?.[k] : undefined);

  return (
    <form className="a-card" style={{ maxWidth: 640 }} onSubmit={onSubmit} noValidate>
      {state && !state.ok && <p className="a-flash a-flash--error" role="alert">{state.error}</p>}
      <div className={`a-field${err("short_title") ? " a-field--error" : ""}`}>
        <label htmlFor="short_title">Short title</label>
        <input id="short_title" name="short_title" required maxLength={120} placeholder="e.g. Forbes Park Corner Home" autoFocus />
        <small>Used on cards, menus and the browser tab.</small>
      </div>
      <div className="a-grid">
        <div className={`a-field${err("type") ? " a-field--error" : ""}`}>
          <label htmlFor="type">Type</label>
          <select id="type" name="type" defaultValue="House & Lot">
            <option>House &amp; Lot</option>
            <option>Lot</option>
            <option>Condominium</option>
          </select>
        </div>
        <div className="a-field">
          <label htmlFor="area">Area</label>
          <input id="area" name="area" maxLength={120} placeholder="e.g. Forbes Park, Makati" />
        </div>
      </div>
      <button className="a-btn a-btn--gold" type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create draft"}
      </button>
    </form>
  );
}
