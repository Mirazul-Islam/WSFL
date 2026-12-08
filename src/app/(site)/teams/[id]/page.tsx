import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/db";
import { deductions, teams } from "@/db/schema";
import { MatchCard } from "@/components/match-card";
import { FormGuide } from "@/components/standings-table";
import { AlbumMeter, Sticker, kitStyle, type StickerPlayer } from "@/components/sticker";
import { TeamBadge } from "@/components/team-badge";
import { getMatches, getPlayerStats, getRosters, getStandings } from "@/lib/queries";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const t = await db.query.teams.findFirst({ where: eq(teams.id, Number((await params).id)) });
  return { title: t?.name ?? "Team" };
}

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

export default async function TeamPage({ params }: Params) {
  const id = Number((await params).id);
  if (!Number.isFinite(id)) notFound();
  const team = await db.query.teams.findFirst({ where: eq(teams.id, id), with: { group: true } });
  if (!team) notFound();

  const [roster, all, tables, stats, deds] = await Promise.all([
    getRosters([id]),
    getMatches(team.seasonId),
    getStandings(team.seasonId),
    getPlayerStats(team.seasonId),
    db.query.deductions.findMany({ where: eq(deductions.teamId, id) }),
  ]);
  const ms = all.filter((m) => m.homeTeamId === id || m.awayTeamId === id);
  const upcoming = ms.filter((m) => ["scheduled", "live", "halftime", "postponed"].includes(m.status));
  const results = ms.filter((m) => m.status === "finished").reverse();
  const row = tables.flatMap((t) => t.rows.map((r, i) => ({ ...r, pos: i + 1, group: t.group }))).find((r) => r.team.id === id);
  const goalsBy = new Map(stats.scorers.map((s) => [s.playerId, s.goals]));
  const cards = stats.discipline.filter((d) => d.team.id === id).reduce((n, d) => ({ y: n.y + d.yellows, r: n.r + d.reds }), { y: 0, r: 0 });

  const players: StickerPlayer[] = roster
    .filter((p) => p.status !== "banned")
    .sort((a, b) => Number(b.isCaptain) - Number(a.isCaptain) || (a.jerseyNumber ?? 99) - (b.jerseyNumber ?? 99) || a.lastName.localeCompare(b.lastName))
    .map((p) => ({
      id: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
      jerseyNumber: p.jerseyNumber,
      position: p.position,
      isCaptain: p.isCaptain,
      status: p.status,
      signed: !!p.waiver,
      // A photo is only shown publicly with a signed waiver that allows media use.
      photo: p.waiver?.mediaConsent ? p.photo : null,
      goals: goalsBy.get(p.id) ?? 0,
    }));
  const have = players.filter((p) => p.signed).length;
  const best = Math.max(0, ...players.map((p) => p.goals));
  const topScorer = players.find((p) => p.goals === best && best > 0);

  return (
    <>
      {/* ───────── Kit hero ───────── */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="kit absolute inset-0 -z-20" style={kitStyle(team)} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/30 via-black/55 to-ink" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_0%,rgba(255,255,255,.18),transparent_55%)]" />
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 md:pb-14 md:pt-16">
          <Link href="/teams" className="text-xs font-semibold uppercase tracking-wider text-white/70 hover:text-white">
            ← The album
          </Link>
          <div className="mt-6 flex flex-col gap-8 md:flex-row md:items-end">
            <div className="flex items-center gap-5 md:gap-7">
              <div className="shrink-0 drop-shadow-[0_20px_40px_rgba(0,0,0,.6)]">
                <TeamBadge team={team} size={92} className="md:hidden" />
                <TeamBadge team={team} size={150} className="hidden md:block" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[.2em] text-white/80">
                  {team.group ? `Group ${team.group.name}` : "Wise SFL"}
                  {row ? ` · ${ordinal(row.pos)}` : ""}
                </p>
                <h1 className="display mt-1 text-[clamp(2.6rem,10vw,6.5rem)] leading-[0.9] text-white drop-shadow-[0_4px_20px_rgba(0,0,0,.5)]">{team.name}</h1>
                {team.captainName && <p className="mt-2 text-sm text-white/75">Captain · {team.captainName}</p>}
              </div>
            </div>
            <div className="md:ml-auto md:w-80">
              {row && (
                <dl className="grid grid-cols-4 overflow-hidden rounded-2xl border border-white/15 bg-black/40 text-center backdrop-blur">
                  {[
                    ["Pts", row.points],
                    ["W-D-L", `${row.won}-${row.drawn}-${row.lost}`],
                    ["GF", row.gf],
                    ["GD", row.gd > 0 ? `+${row.gd}` : row.gd],
                  ].map(([l, v]) => (
                    <div key={l} className="flex flex-col-reverse border-r border-white/10 px-1 py-3 last:border-r-0">
                      <dt className="text-[9px] uppercase tracking-widest text-white/55">{l}</dt>
                      <dd className="display text-2xl text-white">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <AlbumMeter have={have} total={players.length} className="mt-4" />
            </div>
          </div>
        </div>
      </section>

      {/* ───────── The album ───────── */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">13th edition · Official sticker album</p>
            <h2 className="display mt-1 text-4xl">The squad</h2>
          </div>
          {players.length > have && (
            <p className="max-w-sm text-sm text-muted">
              {players.length - have} sticker{players.length - have === 1 ? "" : "s"} still to print. A player&apos;s sticker prints once they sign their waiver; ask your captain to send you your personal waiver link.
            </p>
          )}
        </div>
        {players.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {players.map((p, i) => (
              <Sticker key={p.id} p={p} team={team} code={`${team.shortName} ${String(i + 1).padStart(2, "0")}`} topScorer={p.id === topScorer?.id} />
            ))}
          </div>
        ) : (
          <div className="sticker-slot grid place-items-center rounded-2xl border-2 border-dashed border-white/10 py-16 text-center text-muted">Squad to be announced.</div>
        )}
      </section>

      {/* ───────── Season ───────── */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-14 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="display mb-4 text-3xl">Fixtures & results</h2>
          <div className="space-y-3">
            {[...upcoming, ...results].map((m) => (
              <MatchCard key={m.id} m={m} showDate />
            ))}
            {ms.length === 0 && <p className="text-sm text-muted">No fixtures yet.</p>}
          </div>
        </section>
        <section className="space-y-6">
          <h2 className="display text-3xl">Season so far</h2>
          <div className="card divide-y divide-line">
            {row && row.form.length > 0 && (
              <div className="flex items-center justify-between px-5 py-3.5 text-sm">
                <span className="text-muted">Form</span>
                <FormGuide form={row.form} />
              </div>
            )}
            <div className="flex items-center justify-between px-5 py-3.5 text-sm">
              <span className="text-muted">Top scorer</span>
              <span className="font-semibold">{topScorer ? `${topScorer.firstName} ${topScorer.lastName} · ${topScorer.goals}` : "–"}</span>
            </div>
            <div className="flex items-center justify-between px-5 py-3.5 text-sm">
              <span className="text-muted">Goals for / against</span>
              <span className="font-semibold tabular-nums">{row ? `${row.gf} / ${row.ga}` : "–"}</span>
            </div>
            <div className="flex items-center justify-between px-5 py-3.5 text-sm">
              <span className="text-muted">Cards</span>
              <span className="flex items-center gap-3 font-semibold tabular-nums">
                <span className="flex items-center gap-1"><span className="h-3.5 w-2.5 rounded-sm bg-yellow-300" /> {cards.y}</span>
                <span className="flex items-center gap-1"><span className="h-3.5 w-2.5 rounded-sm bg-red-500" /> {cards.r}</span>
              </span>
            </div>
            <div className="flex items-center justify-between px-5 py-3.5 text-sm">
              <span className="text-muted">Kit</span>
              <span className="flex items-center gap-2">
                <span className="size-5 rounded-full ring-1 ring-white/20" style={{ background: team.primaryColor }} />
                <span className="size-5 rounded-full ring-1 ring-white/20" style={{ background: team.secondaryColor }} />
              </span>
            </div>
          </div>
          {deds.length > 0 && (
            <div className="card p-4">
              <p className="eyebrow mb-2 text-red-300">Points deductions</p>
              <ul className="space-y-1 text-sm text-muted">
                {deds.map((d) => (
                  <li key={d.id}>
                    −{d.points} · {d.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
