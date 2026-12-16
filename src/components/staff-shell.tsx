import Link from "next/link";
import { logout } from "@/app/(auth)/actions";
import type { User } from "@/db/schema";
import { Logo } from "./logo";
import { SideNav, type NavItem } from "./admin-nav";

export function StaffShell({ user, items, area, children }: { user: User; items: NavItem[]; area: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
          <Logo href={area === "Admin" ? "/admin" : "/referee"} sub={`${area} console`} />
          <div className="flex items-center gap-2 lg:hidden">
            <form action={logout}>
              <button className="btn-ghost btn-sm">Log out</button>
            </form>
          </div>
        </div>
        <div className="px-3 pb-3 lg:flex-1 lg:overflow-y-auto lg:px-4 lg:pb-6">
          <SideNav items={items} />
        </div>
        <div className="hidden border-t border-line p-4 lg:block">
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
      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-10 print:p-0 [&_.grid>*]:min-w-0">{children}</main>
    </div>
  );
}

export function AdminHeader({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        <h1 className="display text-[clamp(2rem,7vw,3rem)] leading-[0.95]">{title}</h1>
        {sub && <p className="mt-2 text-sm text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  children,
  actions,
  className = "",
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

/** Friendly empty state for lists and tables. */
export function Empty({ icon = "○", title, children }: { icon?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="grid place-items-center px-4 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-surface-2 text-xl text-subtle">{icon}</span>
      <p className="mt-3 font-semibold">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}
