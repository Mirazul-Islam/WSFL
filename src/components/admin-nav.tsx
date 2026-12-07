"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; badge?: number };

export function SideNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col">
      {items.map((n) => {
        const active = n.href === path || (n.href !== "/admin" && n.href !== "/referee" && path.startsWith(n.href));
        return (
          <Link
            key={n.href}
            href={n.href}
            className={cn(
              "flex shrink-0 items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
              active ? "bg-gold text-ink" : "text-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            {n.label}
            {!!n.badge && <span className={cn("rounded-full px-1.5 text-[10px] font-bold", active ? "bg-ink/20" : "bg-live/20 text-live")}>{n.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
