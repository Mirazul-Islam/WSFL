import Image from "next/image";
import Link from "next/link";
import { ArrowIcon, InstagramIcon, TrophyIcon } from "@/components/icons";
import { AutoRefresh } from "@/components/live";
import { MatchCard } from "@/components/match-card";
import { StandingsTable } from "@/components/standings-table";
import { TeamBadge } from "@/components/team-badge";
import { Countdown } from "@/components/countdown";
import { Avatar } from "@/components/avatar";
import { CHAMPIONS, CURRENT_EDITION, LEAGUE } from "@/lib/league";
import { getActiveSeason, getMatches, getPlayerStats, getStandings, getTeams, isLive } from "@/lib/queries";
import { formatDay, formatTime, localToUtc , kickoffTime, kickoffDateTime } from "@/lib/time";

export default async function Home() {
  const season = await getActiveSeason();
  if (!season) return <EmptyHome />;

  const [matchList, tables, stats, teamList] = await Promise.all([
    getMatches(season.id),
    getStandings(season.id),
    getPlayerStats(season.id),
    getTeams(season.id),
  ]);

  const now = Date.now();
  const live = matchList.filter(isLive);
  const upcoming = matchList.filter((m) => m.status === "scheduled" && m.kickoffAt && m.kickoffAt.getTime() > now - 3600e3).slice(0, 6);
  const results = matchList.filter((m) => m.status === "finished").slice(-4).reverse();
  const next = upcoming[0];
  const startsAt = season.startsOn ? localToUtc(season.startsOn, "20:00") : null;
  const countdownTo = next?.kickoffAt ?? (startsAt && startsAt.getTime() > now ? startsAt : null);

  return (
    <>
      <AutoRefresh enabled={live.length > 0} seconds={15} />

      {/* ---------- HERO ---------- */}
      <section className="hex-bg relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[640px] rounded-full bg-gold/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-56 w-[140%] -rotate-6 bg-gradient-to-r from-gold/0 via-gold/[.07] to-gold/0" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="eyebrow">
              {season.label} · {season.venue}
            </p>
            <h1 className="display mt-4 text-6xl sm:text-7xl md:text-8xl">
              {season.name.split(" ").slice(0, -1).join(" ")} <span className="text-gold">{season.name.split(" ").slice(-1)}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Halifax&apos;s street football tournament. {teamList.length || "8–12"} teams, eight-a-side, one trophy and{" "}
              <span className="font-semibold text-fg">$1,000</span> on the line.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/matches" className="btn-gold px-6 py-3 text-base">
                View fixtures <ArrowIcon size={16} />
              </Link>
              <Link href="/standings" className="btn-ghost px-6 py-3 text-base">
                League table
              </Link>
              <a href={LEAGUE.instagramUrl} target="_blank" rel="noreferrer" className="btn-ghost px-4 py-3 text-base" aria-label="Watch live on Instagram">
                <InstagramIcon size={18} /> Watch live
              </a>
            </div>
          </div>

          <div className="relative">
            {live.length > 0 ? (
              <div className="space-y-3">
                <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-live">
                  <span className="live-dot" /> Live now
                </p>
                {live.map((m) => (
                  <MatchCard key={m.id} m={m} />
                ))}
              </div>
            ) : next ? (
              <Link href={`/matches/${next.id}`} className="card block overflow-hidden transition hover:border-line-2">
                <div className="flex items-center justify-between border-b border-line bg-surface-2 px-5 py-3">
                  <span className="eyebrow">Next match</span>
                  <span className="text-xs text-muted">{next.field ?? season.venue}</span>
                </div>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-8">
                  <div className="flex flex-col items-center gap-3 text-center">
                    <TeamBadge team={next.homeTeam} size={64} />
                    <span className="font-semibold">{next.homeTeam?.name ?? next.homeLabel ?? "TBD"}</span>
                  </div>
                  <div className="text-center">
                    <p className="display text-4xl text-gold">{kickoffTime(next)}</p>
                    <p className="mt-1 text-xs uppercase tracking-wider text-muted">{next.kickoffAt ? formatDay(next.kickoffAt) : ""}</p>
                  </div>
                  <div className="flex flex-col items-center gap-3 text-center">
                    <TeamBadge team={next.awayTeam} size={64} />
                    <span className="font-semibold">{next.awayTeam?.name ?? next.awayLabel ?? "TBD"}</span>
                  </div>
                </div>
                {countdownTo && (
                  <div className="border-t border-line px-5 py-4">
                    <Countdown to={countdownTo.toISOString()} />
                  </div>
                )}
              </Link>
            ) : (
              <div className="card flex flex-col items-center gap-5 p-10 text-center">
                <Image src="/brand/wise-sfl-crest.svg" alt="" width={160} height={160} />
                {countdownTo ? <Countdown to={countdownTo.toISOString()} /> : <p className="text-muted">Fixtures will be announced soon.</p>}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-14 sm:px-6">
        {/* ---------- FIXTURES ---------- */}
        {(upcoming.length > 0 || results.length > 0) && (
          <section className="grid gap-10 lg:grid-cols-2">
            <div>
              <SectionHead title="Upcoming" href="/matches" cta="All fixtures" />
              <div className="grid gap-3 sm:grid-cols-2">
                {upcoming.slice(0, 4).map((m) => (
                  <MatchCard key={m.id} m={m} showDate />
                ))}
                {upcoming.length === 0 && <p className="text-sm text-muted">No upcoming fixtures.</p>}
              </div>
            </div>
            <div>
              <SectionHead title="Latest results" href="/matches?view=results" cta="All results" />
              <div className="grid gap-3 sm:grid-cols-2">
                {results.map((m) => (
                  <MatchCard key={m.id} m={m} showDate />
                ))}
                {results.length === 0 && <p className="text-sm text-muted">No results yet — the season is about to kick off.</p>}
              </div>
            </div>
          </section>
        )}

        {/* ---------- TABLE + SCORERS ---------- */}
        <section className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <SectionHead title="Standings" href="/standings" cta="Full table" />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {tables.map((t) => (
                <div key={t.group.id} className="card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <h3 className="display text-xl">{t.group.id ? `Group ${t.group.name}` : t.group.name}</h3>
                    <span className="text-[11px] uppercase tracking-wider text-subtle">Top {season.qualifiersPerGroup} qualify</span>
                  </div>
                  <StandingsTable rows={t.rows} qualifiers={season.qualifiersPerGroup} compact />
                </div>
              ))}
              {tables.length === 0 && <p className="text-sm text-muted">Groups will be drawn soon.</p>}
            </div>
          </div>
          <div>
            <SectionHead title="Golden boot" href="/stats" cta="All stats" />
            <div className="card divide-y divide-line">
              {stats.scorers.slice(0, 6).map((s, i) => (
                <Link key={s.playerId} href={`/teams/${s.team.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                  <span className={`w-5 font-display text-lg ${i === 0 ? "text-gold" : "text-subtle"}`}>{i + 1}</span>
                  <Avatar name={s.name} photo={s.photo} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.name}</span>
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      <TeamBadge team={s.team} size={14} /> {s.team.name}
                    </span>
                  </span>
                  <span className="display text-2xl">{s.goals}</span>
                </Link>
              ))}
              {stats.scorers.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">No goals yet.</p>}
            </div>
          </div>
        </section>

        {/* ---------- PRIZE + HISTORY ---------- */}
        <section className="card relative overflow-hidden">
          <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-gold/15 blur-3xl" />
          <div className="relative grid gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="eyebrow">Prizes</p>
              <h2 className="display mt-3 text-5xl">
                Trophy + <span className="text-gold">$1,000</span>
              </h2>
              <p className="mt-3 text-muted">Runner-up takes home $200. Top {season.qualifiersPerGroup * Math.max(1, tables.length)} teams in the table go through to the semi-finals.</p>
              <Link href="/about" className="btn-ghost mt-6">
                League history <ArrowIcon size={16} />
              </Link>
            </div>
            <div>
              <div className="mb-4 flex items-center justify-between gap-4"><p className="eyebrow">Hall of champions</p><Link href="/champions" className="text-sm text-gold">All winners &amp; photos →</Link></div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-gold/60 bg-gold/5 px-3 py-2.5">
                  <span className="grid size-[18px] shrink-0 place-items-center font-display text-gold">?</span>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-gold">Edition {CURRENT_EDITION}</p>
                    <p className="truncate text-sm font-semibold">Who&apos;s next?</p>
                  </div>
                </div>
                {[...CHAMPIONS].reverse().slice(0, 5).map((c) => (
                  <div key={c.edition} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-3 py-2.5">
                    <TrophyIcon className="shrink-0 text-gold" size={18} />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-subtle">Edition {c.edition}</p>
                      <p className="truncate text-sm font-semibold">{c.team}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function SectionHead({ title, href, cta }: { title: string; href: string; cta: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="display text-4xl">{title}</h2>
      <Link href={href} className="flex items-center gap-1.5 text-sm font-semibold text-gold hover:text-gold-2">
        {cta} <ArrowIcon size={15} />
      </Link>
    </div>
  );
}

function EmptyHome() {
  return (
    <section className="hex-bg mx-auto flex max-w-3xl flex-col items-center px-6 py-28 text-center">
      <Image src="/brand/wise-sfl-crest.svg" alt="Wise SFL" width={220} height={220} priority />
      <h1 className="display mt-8 text-6xl">
        The <span className="text-gold">street</span> is calling
      </h1>
      <p className="mt-4 text-lg text-muted">The next Wise SFL tournament is being set up. Follow us for announcements.</p>
      <a href={LEAGUE.instagramUrl} className="btn-gold mt-8" target="_blank" rel="noreferrer">
        <InstagramIcon /> @{LEAGUE.instagram}
      </a>
    </section>
  );
}
