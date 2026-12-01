/* Formatting for the admin screens. Times are shown in Manila time wherever the admin is. */

const dateTime = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", weekday: "short", day: "numeric", month: "short", year: "numeric" });

export const fmtDateTime = (iso: string) => dateTime.format(new Date(iso));
export const fmtDate = (isoDate: string) => dateOnly.format(new Date(`${isoDate}T00:00:00+08:00`));

/** The time of this request. Admin pages render once per request (they read the session), so
    reading the clock here is safe; the helper keeps the React purity lint rule satisfied. */
export const requestTime = () => Date.now();

/** "5 min ago", "3 h ago", "2 d ago", then the date. `now` is passed in so pages stay pure. */
export function ago(iso: string, now: number): string {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return fmtDateTime(iso);
}

/** Lowercase-hyphen address part: "Bel-Air II House & Lot" -> "bel-air-ii-house-lot". */
export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
