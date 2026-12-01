import { NextResponse, type NextRequest } from "next/server";
import { fmtDateTime } from "@/lib/admin/format";
import { NotAuthorizedError, requireAdminAction } from "@/lib/auth";
import { fetchAll } from "@/lib/db/fetch-all";
import { LEAD_KIND_LABEL, LEAD_STATUSES, leadStatusLabel } from "@/lib/leads/options";

/* CSV download of leads (opens in Excel or Google Sheets). Admins only. */

/** Quotes a cell and stops spreadsheet formula injection ("=HYPERLINK(…)" typed into a form). */
function cell(v: string | null | undefined): string {
  let s = (v ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  let db;
  try {
    ({ db } = await requireAdminAction());
  } catch (err) {
    if (err instanceof NotAuthorizedError) return NextResponse.json({ error: err.message }, { status: 401 });
    throw err;
  }

  const status = request.nextUrl.searchParams.get("status");
  const filter = LEAD_STATUSES.find((s) => s.value === status)?.value;
  let data;
  try {
    data = await fetchAll((from, to) => {
      const q = db.from("leads").select("*").order("created_at", { ascending: false }).order("id").range(from, to);
      return filter ? q.eq("status", filter) : q;
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Export failed" }, { status: 500 });
  }

  const header = ["Received (Manila)", "Type", "Status", "Name", "Mobile", "Email", "I am a", "Property", "Preferred date", "Preferred time", "Message", "Notes", "Page"];
  const rows = data.map((l) =>
    [
      fmtDateTime(l.created_at),
      LEAD_KIND_LABEL[l.kind],
      leadStatusLabel(l.status),
      l.name,
      l.phone,
      l.email,
      l.buyer_type,
      l.property_label,
      l.preferred_date,
      l.preferred_time,
      l.message,
      l.notes,
      l.page_url,
    ]
      .map(cell)
      .join(","),
  );
  // Byte order mark so Excel reads the file as UTF-8 (₱, ñ, accents).
  const csv = `﻿${[header.map(cell).join(","), ...rows].join("\r\n")}\r\n`;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="filnest-leads-${day}${status ? `-${status}` : ""}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
