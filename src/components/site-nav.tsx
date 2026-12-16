"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MORE_NAV, NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";


export function DesktopNav() {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 lg:flex">
      {NAV.map((n) => {
        const active = path === n.href || path.startsWith(n.href + "/") || (n.href === "/matches" && path.startsWith("/matches"));
        return (
          <Link
            key={n.href}
            href={n.href}
            className={cn(
              "relative whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold uppercase tracking-wider text-muted transition hover:text-fg xl:px-3.5",
              active && "text-fg after:absolute after:inset-x-2.5 xl:after:inset-x-3.5 after:-bottom-[17px] after:h-[3px] after:rounded-t after:bg-gold",
            )}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav({ dashboard }: { dashboard: string | null }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="lg:hidden">
      <button
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid size-10 place-items-center rounded-xl border border-line bg-surface-2"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
        </svg>
      </button>
      {open && (
        <div className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-ink/95 p-4 backdrop-blur-xl">
          <nav className="grid gap-1">
            {[{ href: "/", label: "Home" }, ...NAV, ...MORE_NAV].map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={cn("display rounded-xl px-4 py-3 text-2xl", path === n.href ? "bg-gold text-ink" : "hover:bg-surface-2")}
              >
                {n.label}
              </Link>
            ))}
            <Link href={dashboard ?? "/login"} onClick={() => setOpen(false)} className="mt-2 rounded-xl px-4 py-3 text-sm text-muted hover:bg-surface-2">
              {dashboard ? "Go to my dashboard →" : "Log in (captains & staff) →"}
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
