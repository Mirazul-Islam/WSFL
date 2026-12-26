import { count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages, jobApplications, players, waivers } from "@/db/schema";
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
  const [{ n: newApplications }] = await db.select({ n: count() }).from(jobApplications).where(eq(jobApplications.status, "new"));
  return (
    <StaffShell
      user={user}
      area="Admin"
      items={[
        { href: "/admin", label: "Dashboard", icon: "home" },
        { href: "/admin/matches", label: "Schedule", icon: "calendar", group: "Matchday" },
        { href: "/referee", label: "Live scoring", icon: "whistle", group: "Matchday" },
        { href: "/admin/referees", label: "Referees", icon: "flag", group: "Matchday" },
        { href: "/admin/applications", label: "Applications", badge: newApplications, icon: "file", group: "Matchday" },
        { href: "/admin/discipline", label: "Discipline", icon: "card", group: "Matchday" },
        { href: "/admin/teams", label: "Teams & players", icon: "shield", group: "Teams" },
        { href: "/admin/waivers", label: "Waivers", badge: unsigned, icon: "file", group: "Teams" },
        { href: "/admin/messages", label: "Messages", badge: unread, icon: "inbox", group: "Communication" },
        { href: "/admin/email", label: "Email", icon: "mail", group: "Communication" },
        { href: "/admin/share", label: "Instagram", icon: "camera", group: "Communication" },
        { href: "/admin/sponsors", label: "Sponsors", icon: "star", group: "League" },
        { href: "/admin/users", label: "Staff accounts", icon: "users", group: "League" },
        { href: "/admin/season", label: "Season", icon: "trophy", group: "League" },
        { href: "/admin/activity", label: "Activity log", icon: "list", group: "League" },
      ]}
    >
      {children}
    </StaffShell>
  );
}
