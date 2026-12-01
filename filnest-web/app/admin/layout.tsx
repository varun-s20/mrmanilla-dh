import type { Metadata } from "next";
import { site } from "@/lib/site";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Admin", template: `%s · ${site.brand} admin` },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin">{children}</div>;
}
