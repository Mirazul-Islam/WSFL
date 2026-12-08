import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/db";
import { deductions, teams } from "@/db/schema";
import { Avatar } from "@/components/avatar";
import { MatchCard } from "@/components/match-card";
import { FormGuide } from "@/components/standings-table";
import { TeamBadge } from "@/components/team-badge";
import { getMatches, getPlayerStats, getRosters, getStandings } from "@/lib/queries";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const t = await db._query.teams.findFirst({ where: eq(teams.id, Number((await params).id)) });
  return { title: t?.name ?? "Team" };
}

export default async function TeamPage({ params }: Params) {
  const id = Number((await params).id);
  if (!Number.isFinite(id)) notFound();
  const team = await db._query.teams.findFirst({ where: eq(teams.id, id), with: { group: true } });
  if (!team) notFound();

  const [roster, all, tables, stats, deds] = await Promise.all([
    getRosters([id]),
    getMatches(team.seasonId),
    getStandings(team.seasonId),
    getPlayerStats(team.seasonId),
    db._query.deductions.findMany({ where: and(eq(deductions.teamId, id)) }),
  ]);
  const ms = all.filter((m) => m.homeTeamId === id || m.awayTeamId === id);
  const row = tables.flatMap((t) => t.rows.map((r, i) => ({ ...r, pos: i + 1, group: t.group }))).find((r) => r.team.id === id);
  const goalsBy = new Map(stats.scorers.map((s) => [s.playerId, s.goals]));
  const order = { GK: 0, DEF: 1, MID: 2, FWD: 3 } as Record<string, number>;
  const players = roster.filter((p) => p.status !== "banned").sort((a, b) => (order[a.position ?? ""] ?? 4) - (order[b.position ?? ""] ?? 4) || (a.jerseyNumber ?? 99) - (b.jerseyNumber ?? 99));

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 opacity-25" style={{ background: `radial-gradient(80% 120% at 0% 0%, ${team.primaryColor}, transparent 60%)` }} />
        <div className="hex-bg relative mx-auto flex max-w-7xl flex-col items-start gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center">
          <TeamBadge team={team} size={128} />
          <div className="flex-1">
            <p className="eyebrow">{team.group ? `Group ${team.group.name}` : "Wise SFL"}</p>
            <h1 className="display mt-2 text-6xl md:text-7xl">{team.name}</h1>
            {team.captainName && <p className="mt-2 text-muted">Captain · {team.captainName}</p>}
          </div>
          {row && (
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                ["Pos", row.pos],
                ["Pts", row.points],
                ["W-D-L", `${row.won}-${row.drawn}-${row.lost}`],
                ["GD", row.gd > 0 ? `+${row.gd}` : row.gd],
              ].map(([l, v]) => (
                <div key={l} className="card min-w-20 px-3 py-3">
                  <p className="display text-3xl">{v}</p>
                  <p className="text-[10px] uppercase tracking-widest text-subtle">{l}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-10 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="display mb-4 text-3xl">Squad</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {players.map((p) => (
              <div key={p.id} className="card flex items-center gap-4 p-3">
                <div className="relative">
                  <Avatar name={`${p.firstName} ${p.lastName}`} photo={p.photo} size={52} />
                  {p.jerseyNumber != null && (
                    <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full text-[11px] font-bold" style={{ background: team.primaryColor, color: "#000" }}>
                      {p.jerseyNumber}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {p.firstName} {p.lastName} {p.isCaptain && <span className="ml-1 text-xs font-bold text-gold">(C)</span>}
                  </p>
                  <p className="text-xs uppercase tracking-wider text-muted">{{ GK: "Goalkeeper", DEF: "Defender", MID: "Midfielder", FWD: "Forward" }[p.position ?? ""] ?? "Player"}</p>
                </div>
                {goalsBy.get(p.id) ? <span className="pill bg-gold/10 text-gold">{goalsBy.get(p.id)} G</span> : null}
              </div>
            ))}
            {players.length === 0 && <p className="text-sm text-muted">Squad to be announced.</p>}
          </div>
        </section>
        <section>
          <h2 className="display mb-4 text-3xl">Matches</h2>
          {row && row.form.length > 0 && (
            <div className="mb-4 flex items-center gap-3 text-sm text-muted">
              Form <FormGuide form={row.form} />
            </div>
          )}
          <div className="space-y-3">
            {ms.map((m) => (
              <MatchCard key={m.id} m={m} showDate />
            ))}
            {ms.length === 0 && <p className="text-sm text-muted">No fixtures yet.</p>}
          </div>
          {deds.length > 0 && (
            <div className="card mt-6 p-4">
              <p className="eyebrow mb-2 text-red-300">Points deductions</p>
              <ul className="space-y-1 text-sm text-muted">
                {deds.map((d) => (
                  <li key={d.id}>−{d.points} · {d.reason}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
