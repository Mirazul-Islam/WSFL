import Link from "next/link";
import { AdminHeader } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { getActiveSeason, getGroups, getRosters, getTeams } from "@/lib/queries";

export const metadata = { title: "Teams" };

export default async function AdminTeams() {
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="Teams" sub="Create a season first." />;
  const [teamList, groupList] = await Promise.all([getTeams(season.id), getGroups(season.id)]);
  const roster = await getRosters(teamList.map((t) => t.id));
  return (
    <div>
      <AdminHeader title="Teams & players" sub={`${teamList.length} teams · ${roster.length} players`}>
        <Link href="/admin/teams/new" className="btn-gold">+ New team</Link>
      </AdminHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {teamList.map((t) => {
          const ps = roster.filter((p) => p.teamId === t.id);
          const signed = ps.filter((p) => p.waiver).length;
          return (
            <Link key={t.id} href={`/admin/teams/${t.id}`} className="card flex items-center gap-4 p-4 transition hover:border-line-2">
              <TeamBadge team={t} size={48} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{t.name}</p>
                <p className="text-xs text-muted">
                  {groupList.find((g) => g.id === t.groupId) ? `Group ${groupList.find((g) => g.id === t.groupId)!.name}` : "No group"} · {ps.length} players
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full bg-gold" style={{ width: `${ps.length ? (signed / ps.length) * 100 : 0}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-subtle">{signed}/{ps.length} waivers signed</p>
              </div>
            </Link>
          );
        })}
        {teamList.length === 0 && <p className="text-muted">No teams yet.</p>}
      </div>
    </div>
  );
}
