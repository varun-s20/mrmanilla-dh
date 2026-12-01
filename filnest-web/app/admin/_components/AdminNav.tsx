"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "Dashboard", icon: "grid" },
  { href: "/admin/leads", label: "Leads", icon: "mail" },
  { href: "/admin/properties", label: "Listings", icon: "home" },
  { href: "/admin/account", label: "Account", icon: "key" },
];

const isActive = (href: string, pathname: string | null) =>
  !!pathname && (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

export function AdminNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav className="a-nav" aria-label="Admin">
      {ITEMS.map((it) => (
        <Link key={it.href} href={it.href} aria-current={isActive(it.href, pathname) ? "page" : undefined}>
          <Icon name={it.icon} />
          <span>{it.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function AdminNav() {
  return <AdminNavView pathname={usePathname()} />;
}
