import type { Metadata } from "next";
import Link from "next/link";
import { NewPropertyForm } from "./NewPropertyForm";

export const metadata: Metadata = { title: "New listing" };

export default function NewPropertyPage() {
  return (
    <>
      <div className="a-crumb">
        <Link href="/admin/properties">Listings</Link> / New
      </div>
      <div className="a-head">
        <div>
          <h1>New listing</h1>
          <p className="a-muted">Start with the basics. The listing stays a private draft until you publish it.</p>
        </div>
      </div>
      <NewPropertyForm />
    </>
  );
}
