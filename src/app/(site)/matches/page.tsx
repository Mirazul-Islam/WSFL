import Link from "next/link";
import type { Metadata } from "next";
import { AutoRefresh } from "@/components/live";
import { MatchRow } from "@/components/match-card";
import { PageHeader } from "@/components/page-header";
import { getActiveSeason, getMatches, getTeams } from "@/lib/public-data";
import { isDue, isLive, type MatchWithTeams } from "@/lib/queries";
import { dayLabel, localDateKey } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Matches" };

export default async function MatchesPage({ searchParams }: { searchParams: Promise<{ view?: string; team?: string }> }) {
  const sp = await searchParams;
  const view = sp.view === "results" ? "results" : "fixtures";
  const teamId = sp.team ? Number(sp.team) : null;
  const season = await getActiveSeason();
  const [all, teamList] = season ? await Promise.all([getMatches(season.id), getTeams(season.id)]) : [[], []];

  let list = all.filter((m) => !teamId || m.homeTeamId === teamId || m.awayTeamId === teamId);
  list =
    view === "results"
      ? list.filter((m) => m.status === "finished").reverse()
      : list.filter((m) => m.status !== "finished");

  const byDay = new Map<string, MatchWithTeams[]>();
  for (const m of list) {
    const k = m.kickoffAt ? localDateKey(m.kickoffAt) : "tbc";
    byDay.set(k, [...(byDay.get(k) ?? []), m]);
  }
  const q = (v: string, t: number | null) => `/matches?view=${v}${t ? `&team=${t}` : ""}`;

  return (
    <>
      <AutoRefresh enabled={all.some((m) => isLive(m) || isDue(m))} seconds={all.some(isLive) ? 15 : 30} />
      <PageHeader eyebrow={season ? `${season.name} · ${season.label}` : undefined} title="Matches">
        Kick-offs at 8, 9, 10, 11 p.m. and midnight · All times Halifax (AST)
      </PageHeader>
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl border border-line bg-surface p-1">
            {(["fixtures", "results"] as const).map((v) => (
              <Link
                key={v}
                href={q(v, teamId)}
                className={cn("rounded-lg px-5 py-2 text-sm font-semibold uppercase tracking-wider", view === v ? "bg-gold text-ink" : "text-muted hover:text-fg")}
              >
                {v}
              </Link>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            <Link href={q(view, null)} className={cn("pill shrink-0 border py-1.5", !teamId ? "border-gold text-gold" : "border-line text-muted")}>
              All teams
            </Link>
            {teamList.map((t) => (
              <Link key={t.id} href={q(view, t.id)} className={cn("pill shrink-0 border py-1.5", teamId === t.id ? "border-gold text-gold" : "border-line text-muted hover:text-fg")}>
                {t.shortName}
              </Link>
            ))}
          </div>
        </div>

        {[...byDay.entries()].map(([k, ms]) => (
          <section key={k} className="mb-8">
            <h2 className="mb-2 flex items-center gap-3 text-sm font-semibold uppercase tracking-wider text-muted">
              <span className="h-px w-6 bg-gold" />
              {k === "tbc" ? "Date to be confirmed" : dayLabel(k)}
            </h2>
            <div className="card divide-y divide-line/60 p-1.5">
              {ms.map((m) => (
                <MatchRow key={m.id} m={m} />
              ))}
            </div>
          </section>
        ))}
        {list.length === 0 && (
          <div className="card py-16 text-center text-muted">{view === "results" ? "No results yet." : "No upcoming fixtures scheduled yet."}</div>
        )}
      </div>
    </>
  );
}
