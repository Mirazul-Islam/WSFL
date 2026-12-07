import Link from "next/link";
import { logout } from "@/app/(auth)/actions";
import type { User } from "@/db/schema";
import { Logo } from "./logo";
import { SideNav, type NavItem } from "./admin-nav";

export function StaffShell({ user, items, area, children }: { user: User; items: NavItem[]; area: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur lg:h-dvh lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
          <Logo href={area === "Admin" ? "/admin" : "/referee"} sub={`${area} console`} />
          <div className="flex items-center gap-2 lg:hidden">
            <form action={logout}>
              <button className="btn-ghost btn-sm">Log out</button>
            </form>
          </div>
        </div>
        <div className="px-3 pb-3 lg:px-4">
          <SideNav items={items} />
        </div>
        <div className="absolute inset-x-0 bottom-0 hidden border-t border-line p-4 lg:block">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted"><span className="capitalize">{user.role}</span> · {user.email}</p>
          <div className="mt-3 flex gap-2">
            <Link href="/" className="btn-ghost btn-sm flex-1">View site</Link>
            <form action={logout} className="flex-1">
              <button className="btn-ghost btn-sm w-full">Log out</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-10 print:p-0">{children}</main>
    </div>
  );
}

export function AdminHeader({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
        {sub && <p className="mt-1.5 text-sm text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, children, actions, className = "" }: { title?: React.ReactNode; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {title && <h2 className="font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}
