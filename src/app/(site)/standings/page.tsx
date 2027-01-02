import type { Metadata } from "next";
import Link from "next/link";
import { KnockoutBracket } from "@/components/home-sections";
import { AutoRefresh } from "@/components/live";
import { RaceTable } from "@/components/race-table";
import { ShareImageButton } from "@/components/share-image-button";
import { getActiveSeason, getMatches, getRace } from "@/lib/public-data";
import { isDue } from "@/lib/queries";
import { formatDay, localToUtc } from "@/lib/time";

export const metadata: Metadata = { title: "Table", description: "Live group tables: the race for the Wise SFL semi-finals." };

export default async function StandingsPage() {
  const season = await getActiveSeason();
  const race = season ? await getRace(season.id) : null;
  const due = season ? (await getMatches(season.id)).some((m) => isDue(m)) : false;
  const pct = race && race.total ? Math.round((race.played / race.total) * 100) : 0;
  const winPts = season?.crossoverWinPoints ?? 1;
  const drawPts = season?.crossoverDrawPoints ?? 0;

  return (
    <>
      <AutoRefresh enabled={!!race?.live || due} seconds={race?.live ? 15 : 30} />

      {/* ───────── Hero ───────── */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_130%,rgba(255,194,26,0.18),transparent_60%)]" />
        <div className="hex-bg absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_50%_40%,black,transparent_75%)]" />
        <div className="beam left-[25%] -z-10" aria-hidden />
        <div className="beam beam-r left-[85%] -z-10" aria-hidden />
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-10 sm:px-6 md:pb-14 md:pt-14">
          {race?.live ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-live/50 bg-live/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-live">
              <span className="live-dot" /> Live table · as it stands
            </span>
          ) : (
            <p className="eyebrow">{season ? `${season.name} · ${season.label}` : "Standings"}</p>
          )}
          <h1 className="display mt-4 text-[clamp(3rem,12vw,6rem)] leading-[0.9]">
            The race for <span className="foil-text">the semis</span>
          </h1>
          <p className="mt-4 max-w-2xl text-muted">
            Two groups of five. Every team plays five games: four in its group and one crossover against the opposite group. Group wins: 3 points (1 for a
            draw). Crossover wins: {winPts} point{winPts === 1 ? "" : "s"}{drawPts ? <> ({drawPts} each for a draw)</> : null}. Top {race?.qualifiers ?? 2} in each group go through to the semis.
          </p>

          {race && race.total > 0 && (
            <div className="mt-7 max-w-xl">
              <div className="flex items-baseline justify-between text-xs font-semibold uppercase tracking-wider text-muted">
                <span>
                  <span className="font-display text-2xl text-fg">{race.played}</span> of {race.total} group games played
                </span>
                {race.lastDay && <span className="hidden sm:inline">Moves since {formatDay(localToUtc(race.lastDay, "12:00"))}</span>}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-gold-deep to-gold" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-10 px-4 pt-10 sm:px-6">
        {race?.tables.map((t) => (
          <section key={t.group.id} className="card overflow-hidden pb-2">
            <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-5 sm:px-5">
              <h2 className="display text-3xl sm:text-4xl">{t.group.id ? <>Group <span className="text-gold">{t.group.name}</span></> : t.group.name}</h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle">{t.rows.length} teams</span>
            </div>
            <RaceTable rows={t.rows} qualifiers={t.group.id ? race.qualifiers : 0} />
          </section>
        ))}

        {(!race || race.tables.length === 0) && <div className="card py-16 text-center text-muted">The table will appear once groups are drawn.</div>}

        {race && race.tables.length > 0 && (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <ul className="grid gap-2 text-xs text-muted">
              <li className="flex items-center gap-2">
                <span className="h-3 w-1 rounded bg-gold" /> Semi-final spot · <span className="rounded bg-gold px-1 text-[9px] font-bold text-ink">Q</span> through, whatever happens
              </li>
              <li className="flex items-center gap-2">
                <span className="text-win">▲</span>
                <span className="text-loss">▼</span> {race.live ? "Change against the official table while games are live" : "Places moved on the latest matchday"}
              </li>
              <li>Tie-breakers: points → goal difference → goals scored → wins</li>
              <li>No-shows: a forfeit, 3–0 to the opponent</li>
            </ul>
            <ShareImageButton src="/api/share/table?format=story" filename="wsfl-table.png" label="Share the table" className="btn-ghost btn-sm shrink-0" />
          </div>
        )}

        {race && (race.semis.length > 0 || race.final) && (
          <section>
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <p className="eyebrow">After the groups</p>
                <h2 className="display mt-1 text-4xl">Knockouts</h2>
              </div>
              <Link href="/matches" className="text-sm text-muted hover:text-fg">
                All matches →
              </Link>
            </div>
            <KnockoutBracket semis={race.semis} final={race.final} />
          </section>
        )}
      </div>
    </>
  );
}
