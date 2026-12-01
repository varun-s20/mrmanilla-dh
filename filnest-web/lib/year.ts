import { cacheLife } from "next/cache";

/** The current year for the footer. Cached so pages can still be prerendered. */
export async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
