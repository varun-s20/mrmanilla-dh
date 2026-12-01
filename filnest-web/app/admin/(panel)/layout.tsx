import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { site } from "@/lib/site";
import { signOut } from "../_actions/auth";
import { AdminNav, AdminNavView } from "../_components/AdminNav";

/* Shell for every signed-in admin page. The shell itself is static; the parts that need the
   session (the pages and the "signed in as" line) stream in behind Suspense boundaries. */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="a-shell">
      <aside className="a-side">
        <Link className="a-side__brand" href="/admin">
          <Image src={site.logo.src} alt="" width={32} height={30} />
          <span>
            <b>{site.brand}</b>
            <small>Admin</small>
          </span>
        </Link>
        <Suspense fallback={<AdminNavView pathname={null} />}>
          <AdminNav />
        </Suspense>
        <div className="a-side__foot">
          <Suspense fallback={null}>
            <SignedInAs />
          </Suspense>
          <a href="/" target="_blank" rel="noopener">
            View website ↗
          </a>
          <form action={signOut}>
            <button type="submit">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="a-main" id="main">
        {children}
      </main>
    </div>
  );
}

async function SignedInAs() {
  const { admin } = await requireAdmin();
  return <span className="a-side__user" title={admin.email}>{admin.email}</span>;
}
