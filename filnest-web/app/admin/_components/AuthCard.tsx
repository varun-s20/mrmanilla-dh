import Image from "next/image";
import type { ReactNode } from "react";
import { site } from "@/lib/site";

/** Centred card used by the sign-in, forgot-password and reset-password pages. */
export function AuthCard({ title, intro, children, foot }: { title: string; intro?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  return (
    <main className="a-auth">
      <div className="a-auth__card">
        <div className="a-auth__brand">
          <Image src={site.logo.src} alt="" width={40} height={37} />
          <div>
            <b>{site.brand}</b>
            <small>Admin</small>
          </div>
        </div>
        <h1>{title}</h1>
        {intro && <p className="a-muted">{intro}</p>}
        {children}
        {foot && <div className="a-auth__foot">{foot}</div>}
      </div>
    </main>
  );
}
