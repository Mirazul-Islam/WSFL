"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type NavIcon =
  | "home"
  | "calendar"
  | "whistle"
  | "shield"
  | "file"
  | "inbox"
  | "mail"
  | "camera"
  | "card"
  | "flag"
  | "star"
  | "users"
  | "trophy"
  | "list"
  | "book"
  | "back";
export type NavItem = { href: string; label: string; badge?: number; icon?: NavIcon; group?: string };

const PATHS: Record<NavIcon, string> = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  calendar: "M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 2v4M16 2v4",
  whistle: "M12 12m-8 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M14 9h7v4h-7M9 12h.01",
  shield: "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z",
  file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13l2 2 4-4",
  inbox: "M4 13h4l2 3h4l2-3h4M4 13l2.5-7h11L20 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  camera: "M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM12 13m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0",
  card: "M7 3h8a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM18 6l2 .5-3 14-2-.5",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6v4H9z",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7",
  back: "M15 18l-6-6 6-6",
};

function Icon({ name, className }: { name?: NavIcon; className?: string }) {
  if (!name) return null;
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={cn("shrink-0", className)} aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}

const isActive = (href: string, path: string) => href === path || (href !== "/admin" && href !== "/referee" && path.startsWith(href));

function groups(items: NavItem[]) {
  const out: { name?: string; items: NavItem[] }[] = [];
  for (const it of items) {
    const last = out[out.length - 1];
    if (last && last.name === it.group) last.items.push(it);
    else out.push({ name: it.group, items: [it] });
  }
  return out;
}

function Item({ n, active, onClick }: { n: NavItem; active: boolean; onClick?: () => void }) {
  return (
    <Link
      href={n.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition",
        active ? "bg-gold text-ink shadow-[0_6px_20px_-8px_rgba(255,194,26,0.6)]" : "text-muted hover:bg-surface-2 hover:text-fg",
      )}
    >
      <Icon name={n.icon} className={active ? "" : "text-subtle group-hover:text-fg"} />
      <span className="flex-1 truncate">{n.label}</span>
      {!!n.badge && (
        <span className={cn("min-w-5 rounded-full px-1.5 py-px text-center text-[10px] font-bold tabular-nums", active ? "bg-ink/20" : "bg-live/20 text-red-300")}>{n.badge}</span>
      )}
    </Link>
  );
}

/** Desktop: grouped sidebar. Phones and tablets: a "Menu" button that opens the same list. */
export function SideNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  const current = items.find((n) => isActive(n.href, path));
  const alerts = items.reduce((s, n) => s + (n.badge ?? 0), 0);
  const list = (onClick?: () => void) =>
    groups(items).map((g, i) => (
      <div key={g.name ?? i} className={cn(i > 0 && "mt-4")}>
        {g.name && <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">{g.name}</p>}
        <div className="grid gap-0.5">
          {g.items.map((n) => (
            <Item key={n.href} n={n} active={isActive(n.href, path)} onClick={onClick} />
          ))}
        </div>
      </div>
    ));

  return (
    <>
      <nav className="hidden lg:block">{list()}</nav>
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center gap-3 rounded-xl border border-line-2 bg-surface-2 px-3.5 py-2.5 text-left text-sm font-semibold"
        >
          <Icon name={current?.icon} className="text-gold" />
          <span className="flex-1 truncate">{current?.label ?? "Menu"}</span>
          {alerts > 0 && !open && <span className="rounded-full bg-live/20 px-1.5 py-px text-[10px] font-bold text-red-300">{alerts}</span>}
          <span className="text-xs font-medium text-muted">{open ? "Close" : "Menu"}</span>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} className={cn("text-muted transition", open && "rotate-180")} aria-hidden>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        {open && (
          <div className="mt-2 max-h-[70dvh] overflow-y-auto rounded-2xl border border-line-2 bg-surface p-3 shadow-2xl">
            <div className="grid gap-x-3 sm:grid-cols-2">{list(() => setOpen(false))}</div>
          </div>
        )}
      </div>
    </>
  );
}
