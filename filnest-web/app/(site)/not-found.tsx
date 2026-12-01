import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section">
      <div className="wrap" style={{ textAlign: "center", maxWidth: 640 }}>
        <span className="eyebrow">Page not found</span>
        <h1>
          This address <em>isn&apos;t listed.</em>
        </h1>
        <p className="lead">The page may have moved, or the property may no longer be available.</p>
        <div className="lux-actions" style={{ justifyContent: "center", marginTop: 30 }}>
          <Link className="btn btn--primary" href="/properties">
            View all properties
          </Link>
          <Link className="btn btn--ghost" href="/">
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
