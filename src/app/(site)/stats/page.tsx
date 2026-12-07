import Link from "next/link";
import type { Metadata } from "next";
import { Avatar } from "@/components/avatar";
import { CardIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { TeamBadge } from "@/components/team-badge";
import { getActiveSeason, getPlayerStats, getStandings } from "@/lib/queries";

export const metadata: Metadata = { title: "Stats" };

export default async function StatsPage() {
  const season = await getActiveSeason();
  if (!season) return <PageHeader title="Stats" />;
  const [{ scorers, discipline }, tables] = await Promise.all([getPlayerStats(season.id), getStandings(season.id)]);
  const rows = tables.flatMap((t) => t.rows);
  const best = (k: "gf" | "ga", dir: 1 | -1) => [...rows].filter((r) => r.played).sort((a, b) => dir * (b[k] - a[k]))[0];
  const attack = best("gf", 1);
  const defence = best("ga", -1);
  const totalGoals = rows.reduce((a, r) => a + r.gf, 0);

  return (
    <>
      <PageHeader eyebrow={`${season.name} · ${season.label}`} title="Stats" />
      <div className="mx-auto max-w-7xl space-y-10 px-4 pt-10 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Goals scored" value={totalGoals} />
          <Stat label="Top scorer" value={scorers[0]?.goals ?? 0} sub={scorers[0]?.name ?? "—"} />
          <Stat label="Best attack" value={attack?.gf ?? 0} sub={attack?.team.name ?? "—"} />
          <Stat label="Best defence (conceded)" value={defence?.ga ?? 0} sub={defence?.team.name ?? "—"} />
        </div>
        <div className="grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="display mb-4 text-3xl">Golden boot</h2>
            <PlayerTable rows={scorers} cols={[["Goals", (s) => <span className="display text-xl">{s.goals}</span>]]} empty="No goals yet." />
          </section>
          <section>
            <h2 className="display mb-4 text-3xl">Discipline</h2>
            <PlayerTable
              rows={discipline}
              cols={[
                ["Yellow", (s) => <span className="inline-flex items-center gap-1.5"><CardIcon color="yellow" />{s.yellows}</span>],
                ["Red", (s) => <span className="inline-flex items-center gap-1.5"><CardIcon color="red" />{s.reds}</span>],
              ]}
              empty="A clean season so far."
            />
          </section>
        </div>
      </div>
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs uppercase tracking-wider text-subtle">{label}</p>
      <p className="display mt-2 text-5xl text-gold">{value}</p>
      {sub && <p className="mt-1 truncate text-sm text-muted">{sub}</p>}
    </div>
  );
}

type S = Awaited<ReturnType<typeof getPlayerStats>>["scorers"][number];
function PlayerTable({ rows, cols, empty }: { rows: S[]; cols: [string, (s: S) => React.ReactNode][]; empty: string }) {
  return (
    <div className="card overflow-hidden">
      <table className="table-base">
        <thead>
          <tr>
            <th className="w-10 text-center">#</th>
            <th>Player</th>
            {cols.map(([h]) => (
              <th key={h} className="text-center">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 25).map((s, i) => (
            <tr key={s.playerId}>
              <td className="text-center font-display text-muted">{i + 1}</td>
              <td>
                <div className="flex items-center gap-3">
                  <Avatar name={s.name} photo={s.photo} size={32} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{s.name}</p>
                    <Link href={`/teams/${s.team.id}`} className="flex items-center gap-1.5 text-xs text-muted hover:text-fg">
                      <TeamBadge team={s.team} size={13} /> {s.team.name}
                    </Link>
                  </div>
                </div>
              </td>
              {cols.map(([h, f]) => (
                <td key={h} className="text-center tabular-nums">{f(s)}</td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={2 + cols.length} className="py-10 text-center text-muted">{empty}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
