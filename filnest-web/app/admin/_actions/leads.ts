"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { adminAction, type ActionResult } from "@/lib/auth";
import type { LeadStatus } from "@/lib/db/types";
import { LEAD_STATUSES } from "@/lib/leads/options";

const isStatus = (v: unknown): v is LeadStatus => LEAD_STATUSES.some((s) => s.value === v);
const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

export async function updateLead(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    const id = formData.get("id");
    const status = formData.get("status");
    const notes = String(formData.get("notes") ?? "").slice(0, 10_000);
    if (!isUuid(id) || !isStatus(status)) return { ok: false, error: "That lead couldn't be found." };

    const { error } = await db.from("leads").update({ status, notes }).eq("id", id);
    if (error) throw error;
    refresh();
    return { ok: true, message: "Saved." };
  });
}

/** One-click status change from the leads list. */
export async function setLeadStatus(id: string, status: LeadStatus): Promise<ActionResult> {
  return adminAction(async ({ db }) => {
    if (!isUuid(id) || !isStatus(status)) return { ok: false, error: "That lead couldn't be found." };
    const { error } = await db.from("leads").update({ status }).eq("id", id);
    if (error) throw error;
    refresh();
    return { ok: true };
  });
}

export async function deleteLead(id: string): Promise<ActionResult> {
  const result = await adminAction(async ({ db }) => {
    if (!isUuid(id)) return { ok: false, error: "That lead couldn't be found." };
    const { error } = await db.from("leads").delete().eq("id", id);
    if (error) throw error;
    // Drop the browser's cached copy of the inbox, or it would still list this lead.
    refresh();
    return { ok: true };
  });
  if (result.ok) redirect("/admin/leads?deleted=1");
  return result;
}
