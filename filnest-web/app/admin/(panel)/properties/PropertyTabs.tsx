import Link from "next/link";

export function PropertyTabs({ id, active }: { id: string; active: "details" | "photos" }) {
  return (
    <nav className="a-tabs" aria-label="Listing sections" style={{ marginTop: 10, marginBottom: 0 }}>
      <Link href={`/admin/properties/${id}`} aria-current={active === "details" ? "page" : undefined}>
        Details &amp; price
      </Link>
      <Link href={`/admin/properties/${id}/photos`} aria-current={active === "photos" ? "page" : undefined}>
        Rooms &amp; photos
      </Link>
    </nav>
  );
}
