import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { StandingsTable } from "@/components/standings-table";
import { getActiveSeason, getStandings } from "@/lib/queries";

export const metadata: Metadata = { title: "Standings" };

export default async function StandingsPage() {
  const season = await getActiveSeason();
  const tables = season ? await getStandings(season.id) : [];
  return (
    <>
      <PageHeader eyebrow={season ? `${season.name} · ${season.label}` : undefined} title="League table">
        Group matches: 3 points for a win, 1 for a draw. Crossover matches against the other group: {season?.crossoverWinPoints ?? 1} point
        {(season?.crossoverWinPoints ?? 1) === 1 ? "" : "s"} for a win. Points deductions for misconduct, lateness or no-shows are shown in red.
      </PageHeader>
      <div className="mx-auto max-w-7xl space-y-8 px-4 pt-10 sm:px-6">
        {tables.map((t) => (
          <section key={t.group.id} className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="display text-3xl">{t.group.id ? `Group ${t.group.name}` : t.group.name}</h2>
            </div>
            <StandingsTable rows={t.rows} qualifiers={season?.qualifiersPerGroup ?? 2} />
          </section>
        ))}
        {tables.length === 0 && <div className="card py-16 text-center text-muted">The table will appear once groups are drawn.</div>}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
          <span className="flex items-center gap-2"><span className="h-3 w-[3px] rounded bg-gold" /> Qualifies for semi-finals</span>
          <span>Tie-breakers: points → goal difference → goals scored → wins</span>
          <span>No-shows: 3–0 to the opponent and a 5-point deduction</span>
        </div>
      </div>
    </>
  );
}
