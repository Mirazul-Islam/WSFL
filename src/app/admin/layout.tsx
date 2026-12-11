import { count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages, players, waivers } from "@/db/schema";
import { StaffShell } from "@/components/staff-shell";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Admin", template: "%s · Admin · Wise SFL" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [{ n: unsigned }] = await db
    .select({ n: count() })
    .from(players)
    .leftJoin(waivers, eq(waivers.playerId, players.id))
    .where(isNull(waivers.id));
  const [{ n: unread }] = await db.select({ n: count() }).from(contactMessages).where(eq(contactMessages.handled, false));
  return (
    <StaffShell
      user={user}
      area="Admin"
      items={[
        { href: "/admin", label: "Dashboard" },
        { href: "/admin/matches", label: "Schedule" },
        { href: "/referee", label: "Live scoring" },
        { href: "/admin/teams", label: "Teams & players" },
        { href: "/admin/waivers", label: "Waivers", badge: unsigned },
        { href: "/admin/messages", label: "Messages", badge: unread },
        { href: "/admin/email", label: "Email" },
        { href: "/admin/share", label: "Instagram" },
        { href: "/admin/discipline", label: "Discipline" },
        { href: "/admin/referees", label: "Referees" },
        { href: "/admin/sponsors", label: "Sponsors" },
        { href: "/admin/users", label: "Staff accounts" },
        { href: "/admin/season", label: "Season" },
        { href: "/admin/activity", label: "Activity log" },
      ]}
    >
      {children}
    </StaffShell>
  );
}
