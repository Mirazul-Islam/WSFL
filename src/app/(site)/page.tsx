import Image from "next/image";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Countdown } from "@/components/countdown";
import { KnockoutBracket, MatchdayBoard, Ticker } from "@/components/home-sections";
import { ArrowIcon, InstagramIcon, TrophyIcon } from "@/components/icons";
import { Intro } from "@/components/intro";
import { IntroBoot } from "@/components/intro-boot";
import { AutoRefresh } from "@/components/live";
import { MatchCard } from "@/components/match-card";
import { StandingsTable } from "@/components/standings-table";
import { TeamBadge } from "@/components/team-badge";
import { GALLERY } from "@/lib/gallery";
import { CHAMPIONS, CURRENT_EDITION, LEAGUE } from "@/lib/league";
import { getActiveSeason, getMatches, getPlayerStats, getStandings, getTeams, isLive, type MatchWithTeams } from "@/lib/queries";
import { formatDay, kickoffTime, localDateKey, localToUtc } from "@/lib/time";

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

/** Matches up to 6 AM belong to the previous evening's matchday (games run late into the night). */
const nightKey = (d: Date) => localDateKey(new Date(d.getTime() - 6 * 3600e3));

/** Deterministic gold dust (same on server and client). */
const DUST = Array.from({ length: 26 }, (_, i) => {
  const r = (k: number) => ((Math.sin(i * 71.7 + k * 19.3) + 1) / 2) % 1;
  return { left: `${(r(1) * 100).toFixed(1)}%`, size: 2 + Math.round(r(2) * 3), duration: `${(10 + r(3) * 10).toFixed(1)}s`, delay: `-${(r(4) * 18).toFixed(1)}s`, drift: `${Math.round((r(5) - 0.5) * 100)}px` };
});

export default async function Home() {
  const season = await getActiveSeason();
  const edition = `${ordinal(CURRENT_EDITION)} edition`;
  if (!season)
    return (
      <>
        <IntroBoot />
        <Intro edition={`${edition} · ${LEAGUE.venue}`} />
        <EmptyHome />
      </>
    );

  const [matchList, tables, stats, teamList] = await Promise.all([
    getMatches(season.id),
    getStandings(season.id),
    getPlayerStats(season.id),
    getTeams(season.id),
  ]);

  const now = Date.now();
  const live = matchList.filter(isLive);
  const upcoming = matchList.filter((m) => m.status === "scheduled" && m.kickoffAt && m.kickoffAt.getTime() > now - 3600e3);
  const results = matchList.filter((m) => m.status === "finished").sort((a, b) => (b.kickoffAt?.getTime() ?? 0) - (a.kickoffAt?.getTime() ?? 0));
  const next = upcoming[0];

  // The matchday to feature: the one being played now, else the next one, else the last one.
  const focus = live[0] ?? next ?? results[0];
  const focusKey = focus?.kickoffAt ? nightKey(focus.kickoffAt) : null;
  const night = focusKey ? matchList.filter((m) => m.kickoffAt && nightKey(m.kickoffAt) === focusKey) : [];
  // Compare matchdays (not calendar dates), so a match at 12:30 AM still reads as "Tonight".
  const nightIsToday = focusKey === nightKey(new Date(now));
  const nightLabel = !focusKey
    ? null
    : nightIsToday
      ? "Tonight"
      : focusKey === nightKey(new Date(now + 864e5))
        ? "Tomorrow"
        : focusKey === nightKey(new Date(now - 864e5))
          ? "Last night"
          : formatDay(localToUtc(focusKey, "12:00"));
  const firstUp = night.find((m) => m.status === "scheduled" && m.kickoffAt && m.kickoffAt.getTime() > now);
  const heroIds = new Set(live.length ? live.map((m) => m.id) : next ? [next.id] : []);
  const later = upcoming.filter((m) => !night.includes(m)).slice(0, 4);

  const startsAt = season.startsOn ? localToUtc(season.startsOn, "20:00") : null;
  const countdownTo = next?.kickoffAt && !next.timeTbc ? next.kickoffAt : startsAt && startsAt.getTime() > now ? startsAt : null;

  const semis = matchList.filter((m) => m.stage === "semi");
  const final = matchList.find((m) => m.stage === "final");

  const status = live.length
    ? { tone: "live" as const, text: `Live now · ${live.length} match${live.length > 1 ? "es" : ""} on` }
    : nightIsToday && firstUp
      ? { tone: "gold" as const, text: `Matchday today · first kick-off ${kickoffTime(firstUp)}` }
      : next?.kickoffAt
        ? { tone: "gold" as const, text: `Next matchday · ${formatDay(next.kickoffAt)}` }
        : { tone: "muted" as const, text: "Season complete" };

  const recentChamps = [...CHAMPIONS].reverse().slice(0, 3).map((c) => ({ ...c, photo: GALLERY.find((g) => g.edition === c.edition) }));

  return (
    <>
      <IntroBoot />
      <Intro edition={`${edition} · ${season.label}`} />
      <AutoRefresh enabled={live.length > 0} seconds={15} />

      {/* ───────── Hero ───────── */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_120%,rgba(255,194,26,0.2),transparent_55%),radial-gradient(ellipse_at_20%_-20%,rgba(255,255,255,0.06),transparent_50%)]" />
        <div className="hex-bg absolute inset-0 -z-10 opacity-70 [mask-image:radial-gradient(ellipse_at_60%_50%,black,transparent_75%)]" />
        <div className="beam left-[30%] -z-10" aria-hidden />
        <div className="beam beam-r left-[92%] -z-10" aria-hidden />
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          {DUST.map((d, i) => (
            <span key={i} className="dust" style={{ left: d.left, width: d.size, height: d.size, animationDuration: d.duration, animationDelay: d.delay, ["--drift" as string]: d.drift }} />
          ))}
        </div>

        {/* Mobile order: headline → match card → buttons. Desktop: text on the left, card on the right. */}
        <div className="mx-auto grid max-w-7xl gap-7 px-4 pb-10 pt-7 sm:px-6 sm:pt-12 md:pb-20 md:pt-20 lg:grid-cols-[1.2fr_1fr] lg:gap-x-14 lg:gap-y-8">
          <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
            <span
              className={`inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider sm:text-xs ${
                status.tone === "live" ? "border-live/50 bg-live/10 text-live" : status.tone === "gold" ? "border-gold/40 bg-gold/10 text-gold" : "border-line text-muted"
              }`}
            >
              {status.tone === "live" ? <span className="live-dot" /> : <span className="size-1.5 shrink-0 rounded-full bg-current" />}
              <span className="truncate">{status.text}</span>
            </span>
            <h1 className="display mt-5 text-[clamp(3.2rem,15vw,6.6rem)] leading-[0.88] lg:mt-6">
              Wise SFL
              <br />
              <span className="foil-text">{edition}</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-muted sm:mt-6 sm:text-lg">
              {season.label} at the {season.venue}. {teamList.length || "8–12"} teams, eight-a-side, one trophy and{" "}
              <span className="font-semibold text-fg">$1,000</span> on the line.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap lg:col-start-1 lg:row-start-2 lg:self-start">
            <Link href="/matches" className="btn-gold py-3 text-base sm:px-6">
              Fixtures <ArrowIcon size={16} />
            </Link>
            <Link href="/standings" className="btn-ghost py-3 text-base sm:px-6">
              Live table
            </Link>
            <a href={LEAGUE.instagramUrl} target="_blank" rel="noreferrer" className="btn-ghost col-span-2 py-3 text-base sm:col-span-1 sm:px-5">
              <InstagramIcon size={18} /> Watch live on Instagram
            </a>
          </div>

          {/* Feature card: live match, else next kick-off */}
          <div className="gold-frame row-start-2 rounded-[26px] p-[2px] shadow-[0_40px_120px_-50px_rgba(255,194,26,0.55)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
            <div className="overflow-hidden rounded-[24px] bg-surface">
              {live.length > 0 ? (
                <div className="space-y-3 p-4">
                  <p className="flex items-center gap-2 px-1 text-sm font-semibold uppercase tracking-wider text-live">
                    <span className="live-dot" /> Live now
                  </p>
                  {live.map((m) => (
                    <MatchCard key={m.id} m={m} />
                  ))}
                </div>
              ) : next ? (
                <Link href={`/matches/${next.id}`} className="block">
                  <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-3 sm:px-5">
                    <span className="eyebrow">Next kick-off</span>
                    <span className="text-xs text-muted">{next.field ?? season.venue}</span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-6 sm:gap-4 sm:px-5 sm:py-9">
                    <TeamSide m={next} side="home" />
                    <div className="text-center">
                      <p className="display whitespace-nowrap text-4xl text-gold sm:text-5xl">{kickoffTime(next)}</p>
                      <p className="mt-1 text-xs uppercase tracking-wider text-muted">{next.kickoffAt ? formatDay(next.kickoffAt) : ""}</p>
                    </div>
                    <TeamSide m={next} side="away" />
                  </div>
                  {countdownTo && (
                    <div className="border-t border-line bg-surface-2/50 px-3 py-4 sm:px-5">
                      <Countdown to={countdownTo.toISOString()} />
                    </div>
                  )}
                </Link>
              ) : (
                <div className="flex flex-col items-center gap-5 p-10 text-center">
                  <Image src="/brand/wise-sfl-crest.svg" alt="" width={140} height={140} />
                  <p className="text-muted">{final?.status === "finished" ? "That's a wrap. See you next edition." : "Fixtures will be announced soon."}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Ticker results={results.slice(0, 6)} upcoming={[...live, ...upcoming].slice(0, 8)} />

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:space-y-24 sm:px-6 sm:pt-16">
        {/* ───────── Matchday board ───────── */}
        {night.some((m) => !heroIds.has(m.id)) && (
          <section className="reveal">
            <SectionHead
              eyebrow={live.length ? "Live at the BMO Centre" : "Matchday"}
              title={nightLabel === "Last night" ? "Last night at the BMO Centre" : `${nightLabel} at the BMO Centre`}
              href="/matches"
              cta="Full schedule"
            />
            <MatchdayBoard matches={night} />
          </section>
        )}

        {/* ───────── The race for the semis ───────── */}
        <section className="reveal">
          <SectionHead eyebrow="Top two in each group go through" title="The race for the semis" href="/standings" cta="Full table" />
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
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
            <KnockoutBracket semis={semis} final={final} />
          </div>
        </section>

        {/* ───────── Coming up · Results · Golden boot ───────── */}
        <section className="reveal grid gap-10 lg:grid-cols-3">
          <div>
            <SectionHead title="Coming up" href="/matches" cta="All" />
            <div className="space-y-3">
              {later.map((m) => (
                <MatchCard key={m.id} m={m} showDate />
              ))}
              {later.length === 0 && <p className="text-sm text-muted">Nothing else scheduled yet.</p>}
            </div>
          </div>
          <div>
            <SectionHead title="Results" href="/matches?view=results" cta="All" />
            <div className="space-y-3">
              {results.slice(0, 4).map((m) => (
                <MatchCard key={m.id} m={m} showDate />
              ))}
              {results.length === 0 && <p className="text-sm text-muted">No results yet. The {edition} is about to kick off.</p>}
            </div>
          </div>
          <div>
            <SectionHead title="Golden boot" href="/stats" cta="Stats" />
            <div className="card divide-y divide-line overflow-hidden">
              {stats.scorers.slice(0, 6).map((s, i) => (
                <Link key={s.playerId} href={`/teams/${s.team.id}`} className={`flex items-center gap-3 px-4 py-3 hover:bg-surface-2 ${i === 0 ? "bg-gold/[0.06]" : ""}`}>
                  <span className={`w-5 font-display text-lg ${i === 0 ? "text-gold" : "text-subtle"}`}>{i + 1}</span>
                  <Avatar name={s.name} photo={s.photo} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.name}</span>
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      <TeamBadge team={s.team} size={14} /> {s.team.name}
                    </span>
                  </span>
                  <span className={`display text-2xl ${i === 0 ? "foil-text" : ""}`}>{s.goals}</span>
                </Link>
              ))}
              {stats.scorers.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted">No goals yet. Who scores first?</p>}
            </div>
          </div>
        </section>

        {/* ───────── Trophy + champions ───────── */}
        <section className="reveal">
          <div className="gold-frame rounded-[28px] p-[2px]">
            <div className="card-back relative grid gap-10 overflow-hidden rounded-[26px] p-6 sm:p-10 lg:grid-cols-[1fr_1.3fr] lg:items-center">
              <div>
                <p className="eyebrow">What they&apos;re playing for</p>
                <h2 className="display mt-3 text-6xl sm:text-7xl">
                  Trophy + <span className="foil-text">$1,000</span>
                </h2>
                <p className="mt-4 max-w-md text-muted">
                  The runner-up takes home $200. {CHAMPIONS.length} clubs have lifted it before. Reigning champions{" "}
                  <span className="font-semibold text-fg">{CHAMPIONS[CHAMPIONS.length - 1]?.team}</span> are the team to beat.
                </p>
                <Link href="/champions" className="btn-gold mt-7">
                  <TrophyIcon size={16} /> Hall of champions
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {recentChamps.map((c) => (
                  <Link key={c.edition} href="/champions" className="group gold-frame rounded-2xl p-[2px] transition hover:-translate-y-1">
                    <div className="overflow-hidden rounded-[14px] bg-[#0c0c10]">
                      <div className="relative aspect-[3/4] overflow-hidden">
                        {c.photo && (
                          <Image src={c.photo.src} alt={`${c.team}, ${ordinal(c.edition)} champions`} fill sizes="(min-width: 1024px) 15vw, 30vw" className="object-cover transition duration-500 group-hover:scale-105" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c10] via-transparent to-black/40" />
                        <span className="outline-num display absolute left-2 top-1 text-4xl sm:text-5xl">{String(c.edition).padStart(2, "0")}</span>
                      </div>
                      <div className="px-2.5 pb-3 pt-1 sm:px-3">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-gold sm:text-[10px]">{ordinal(c.edition)} champions</p>
                        <p className="display truncate text-base sm:text-xl">{c.team}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function TeamSide({ m, side }: { m: MatchWithTeams; side: "home" | "away" }) {
  const team = side === "home" ? m.homeTeam : m.awayTeam;
  const label = side === "home" ? m.homeLabel : m.awayLabel;
  return (
    <div className="flex min-w-0 flex-col items-center gap-2.5 text-center sm:gap-3">
      <TeamBadge team={team} size={48} className="sm:hidden" />
      <TeamBadge team={team} size={68} className="hidden sm:block" />
      <span className="line-clamp-3 text-sm font-semibold leading-tight sm:line-clamp-2 sm:text-base">{team?.name ?? label ?? "TBD"}</span>
    </div>
  );
}

function SectionHead({ eyebrow, title, href, cta }: { eyebrow?: string; title: string; href: string; cta: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 sm:mb-6">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="display text-[2rem] leading-[0.95] sm:text-5xl">{title}</h2>
      </div>
      <Link href={href} className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-gold hover:text-gold-2">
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
