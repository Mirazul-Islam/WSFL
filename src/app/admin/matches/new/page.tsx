import { eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { MatchForm } from "@/components/admin-forms";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { getActiveSeason, getGroups, getTeams } from "@/lib/queries";

export const metadata = { title: "New match" };

export default async function NewMatch() {
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="New match" sub="Create a season first." />;
  const [teamList, groupList, refs] = await Promise.all([
    getTeams(season.id),
    getGroups(season.id),
    db.query.users.findMany({ where: or(inArray(users.role, ["referee", "admin"]), eq(users.canReferee, true)), columns: { id: true, name: true, active: true } }),
  ]);
  return (
    <div className="max-w-4xl">
      <AdminHeader title="New match" />
      <Panel><MatchForm seasonId={season.id} teams={teamList} groups={groupList} referees={refs.filter((r) => r.active)} /></Panel>
    </div>
  );
}
