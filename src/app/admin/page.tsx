import Link from "next/link";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { ActionForm, Submit } from "@/components/forms";
import { importOfficialSchedule } from "@/app/admin/actions";
import { TeamBadge } from "@/components/team-badge";
import { db } from "@/db";
import { LEAGUE } from "@/lib/league";
import { getActiveSeason, getMatches, getRosters, getTeams, isLive } from "@/lib/queries";
import { formatDateTime , kickoffTime, kickoffDateTime } from "@/lib/time";

export default async function AdminDashboard() {
  const season = await getActiveSeason();
  if (!season)
    return (
      <div>
        <AdminHeader title="Welcome" sub="Load the official schedule, or create your own season." />
        <ImportScheduleCard />
        <Link href="/admin/season?new=1" className="btn-ghost mt-4">Create a season by hand</Link>
      </div>
    );
  const [teamList, matchList, refs] = await Promise.all([
    getTeams(season.id),
    getMatches(season.id),
    db.query.users.findMany({ columns: { id: true, role: true, active: true } }),
  ]);
  const roster = await getRosters(teamList.map((t) => t.id));
  const signed = roster.filter((p) => p.waiver).length;
  const finished = matchList.filter((m) => m.status === "finished").length;
  const upcoming = matchList.filter((m) => m.status === "scheduled" && m.kickoffAt && m.kickoffAt.getTime() > Date.now()).slice(0, 6);
  const live = matchList.filter(isLive);
  const noRef = matchList.filter((m) => m.status === "scheduled" && !m.refereeId).length;
  const feeDue = (playersCount: number) => LEAGUE.fees.team + Math.max(0, playersCount - LEAGUE.fees.playersIncluded) * LEAGUE.fees.extraPlayer;

  return (
    <div className="space-y-8">
      <AdminHeader title="Dashboard" sub={`${season.name} · ${season.label}`}>
        <Link href="/admin/matches/new" className="btn-gold">+ New match</Link>
        <Link href="/admin/teams/new" className="btn-ghost">+ New team</Link>
      </AdminHeader>

      {matchList.length === 0 && <ImportScheduleCard />}

      {live.length > 0 && (
        <div className="card flex flex-wrap items-center gap-4 border-live/40 bg-live/5 p-4">
          <span className="flex items-center gap-2 text-sm font-semibold text-live"><span className="live-dot" /> {live.length === 1 ? "1 match live now" : `${live.length} matches live now`}</span>
          {live.map((m) => (
            <Link key={m.id} href={`/referee/matches/${m.id}`} className="btn-ghost btn-sm">
              {m.homeTeam?.shortName} {m.homeScore}–{m.awayScore} {m.awayTeam?.shortName} · open console
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Teams" value={teamList.length} sub={`${roster.length} players registered`} href="/admin/teams" />
        <Kpi label="Waivers signed" value={`${signed}/${roster.length}`} sub={`${roster.length - signed} outstanding`} href="/admin/waivers" warn={roster.length - signed > 0} />
        <Kpi label="Matches played" value={`${finished}/${matchList.length}`} sub={noRef ? `${noRef} without a referee` : "All matches have referees"} href="/admin/matches" warn={noRef > 0} />
        <Kpi label="Staff" value={refs.filter((r) => r.active).length} sub={`${refs.filter((r) => r.role === "referee" && r.active).length} referees`} href="/admin/users" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <Panel title="Coming up" actions={<Link href="/admin/matches" className="text-sm text-gold">Full schedule →</Link>}>
          <ul className="divide-y divide-line">
            {upcoming.map((m) => (
              <li key={m.id}>
                <Link href={`/admin/matches/${m.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-3 hover:text-gold sm:flex sm:gap-3">
                  <span className="text-xs text-muted sm:w-36 sm:shrink-0">{kickoffDateTime(m)}</span>
                  <span className="col-start-1 row-start-2 flex min-w-0 items-center gap-2 sm:flex-1">
                    <TeamBadge team={m.homeTeam} size={20} />
                    <span className="min-w-0 truncate text-sm font-semibold">{m.homeTeam?.name ?? m.homeLabel} <span className="text-subtle">vs</span> {m.awayTeam?.name ?? m.awayLabel}</span>
                    <TeamBadge team={m.awayTeam} size={20} />
                  </span>
                  {!m.refereeId && <span className="pill col-start-2 row-span-2 row-start-1 bg-amber-500/15 text-amber-300">No ref</span>}
                </Link>
              </li>
            ))}
            {upcoming.length === 0 && <li className="py-6 text-center text-sm text-muted">Nothing scheduled. <Link className="text-gold" href="/admin/matches/generate">Generate fixtures →</Link></li>}
          </ul>
        </Panel>
        <Panel title="Team readiness">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr><th>Team</th><th className="text-center">Players</th><th className="text-center">Waivers</th><th className="text-right">Paid</th></tr>
              </thead>
              <tbody>
                {teamList.map((t) => {
                  const ps = roster.filter((p) => p.teamId === t.id);
                  const ws = ps.filter((p) => p.waiver).length;
                  const due = feeDue(ps.length);
                  return (
                    <tr key={t.id}>
                      <td><Link href={`/admin/teams/${t.id}`} className="flex items-center gap-2 whitespace-nowrap font-medium hover:text-gold"><TeamBadge team={t} size={20} />{t.name}</Link></td>
                      <td className={`text-center ${ps.length < LEAGUE.roster.min ? "text-amber-300" : "text-muted"}`}>{ps.length}</td>
                      <td className={`text-center ${ws < ps.length ? "text-amber-300" : "text-green-400"}`}>{ws}/{ps.length}</td>
                      <td className={`text-right tabular-nums ${t.amountPaid >= due ? "text-green-400" : "text-amber-300"}`}>${t.amountPaid}<span className="text-subtle">/{due}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Kpi({ label, value, sub, href, warn }: { label: string; value: React.ReactNode; sub: string; href: string; warn?: boolean }) {
  return (
    <Link href={href} className="card group block p-4 transition hover:-translate-y-0.5 hover:border-gold/40 sm:p-5">
      <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-subtle">
        {label}
        <span className="text-muted opacity-0 transition group-hover:opacity-100">→</span>
      </p>
      <p className="display mt-2 text-3xl sm:text-4xl">{value}</p>
      <p className={`mt-1 text-xs ${warn ? "text-amber-300" : "text-muted"}`}>{sub}</p>
    </Link>
  );
}

function ImportScheduleCard() {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-4 border-gold/40 bg-gold/5 p-5">
      <div className="max-w-2xl">
        <p className="font-semibold">No matches yet — load the official 13th Annual Tournament schedule</p>
        <p className="mt-1 text-sm text-muted">
          Adds the 10 teams (Groups A and B) and all 28 matches, 8 Dec 2026 – 3 Feb 2027. Safe to run again: nothing is duplicated.
        </p>
      </div>
      <ActionForm action={importOfficialSchedule} confirm="Import the official Winter 2026 teams and schedule?">
        <Submit pendingText="Importing…">Load official schedule</Submit>
      </ActionForm>
    </div>
  );
}
