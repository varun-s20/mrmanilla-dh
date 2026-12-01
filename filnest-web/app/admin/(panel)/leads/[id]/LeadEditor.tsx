"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/auth";
import type { LeadStatus } from "@/lib/db/types";
import { LEAD_STATUSES } from "@/lib/leads/options";
import { deleteLead, updateLead } from "../../../_actions/leads";
import { useFormAction } from "../../../_components/useFormAction";

export function LeadEditor({ id, status, notes }: { id: string; status: LeadStatus; notes: string }) {
  const [state, onSubmit, pending] = useFormAction<ActionResult | null>(updateLead, null);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState("");

  return (
    <>
      <form className="a-card" onSubmit={onSubmit}>
        <h2>Follow-up</h2>
        {state && !state.ok && <p className="a-flash a-flash--error" role="alert">{state.error}</p>}
        {state?.ok && <p className="a-flash a-flash--ok" role="status">{state.message}</p>}
        <input type="hidden" name="id" value={id} />
        <div className="a-field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status}>
            {LEAD_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="a-field">
          <label htmlFor="notes">Private notes</label>
          <textarea id="notes" name="notes" className="tall" defaultValue={notes} placeholder="Called 1 Dec, viewing set for Sat 10am…" />
          <small>Only admins see these.</small>
        </div>
        <button className="a-btn a-btn--block" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </form>

      <div className="a-card a-danger">
        <h3>Delete this lead</h3>
        <p className="a-muted" style={{ fontSize: ".85rem" }}>
          For spam, or when the person asks for their details to be removed (Data Privacy Act). This can&apos;t be undone.
        </p>
        {deleteError && <p className="a-flash a-flash--error">{deleteError}</p>}
        <button
          type="button"
          className="a-btn a-btn--danger a-btn--sm"
          disabled={deleting}
          onClick={() => {
            if (!confirm("Delete this lead permanently?")) return;
            startDelete(async () => {
              const r = await deleteLead(id);
              if (r && !r.ok) setDeleteError(r.error);
            });
          }}
        >
          {deleting ? "Deleting…" : "Delete lead"}
        </button>
      </div>
    </>
  );
}
