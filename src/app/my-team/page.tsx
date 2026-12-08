import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { teams } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Where a captain lands after logging in: their team's captain page. */
export default async function MyTeam() {
  const u = await getCurrentUser();
  if (!u) redirect("/login?next=/my-team");
  if (u.role === "admin") redirect("/admin/teams");
  if (u.role === "referee") redirect("/referee");
  const team = u.teamId ? await db.query.teams.findFirst({ where: eq(teams.id, u.teamId) }) : null;
  if (!team) redirect("/login?denied=1");
  redirect(`/captain/${team.captainToken}`);
}
