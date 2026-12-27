import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { lineups, type Team } from "@/db/schema";
import { LineupPitch } from "@/components/lineup-pitch";
import { GoalFlash, ScoreBug } from "@/components/broadcast";
import { CopyButton, ShareWhatsApp } from "@/components/copy-button";
import { Countdown } from "@/components/countdown";
import { BallIcon, CardIcon } from "@/components/icons";
import { AutoRefresh, LiveClock } from "@/components/live";
import { matchMinute } from "@/lib/match-clock";
import { ShareImageButton } from "@/components/share-image-button";
import { TeamBadge } from "@/components/team-badge";
import { STAGE_LABEL, siteUrl } from "@/lib/league";
import { getMatchDetail, getRosters, getStandings, isDue, type Form } from "@/lib/queries";
import { formatDay, kickoffTime } from "@/lib/time";
import { cn, contrastText } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };
type Detail = NonNullable<Awaited<ReturnType<typeof getMatchDetail>>>;
type Ev = Detail["events"][number];

const teamName = (t: Team | null, label: string | null) => t?.name ?? label ?? "TBD";
const isGoal = (e: Pick<Ev, "type">) => e.type === "goal" || e.type === "penalty_goal" || e.type === "own_goal";
const EVENT_LABEL: Record<string, string> = { goal: "Goal", penalty_goal: "Penalty", own_goal: "Own goal", yellow: "Yellow card", red: "Red card" };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const m = await getMatchDetail(Number((await params).id));
  if (!m) return { title: "Match" };
  const h = teamName(m.homeTeam, m.homeLabel);
  const a = teamName(m.awayTeam, m.awayLabel);
  const played = m.status !== "scheduled" && m.status !== "postponed" && m.status !== "cancelled";
  const title = played ? `${h} ${m.homeScore}–${m.awayScore} ${a}` : `${h} vs ${a}`;
  return {
    title,
    openGraph: played ? { title, images: [{ url: `/api/share/result/${m.id}?format=post`, width: 1080, height: 1350 }] } : { title },
  };
}

export default async function MatchPage({ params }: Params) {
  const id = Number((await params).id);
  if (!Number.isFinite(id)) notFound();
  const m = await getMatchDetail(id);
  if (!m) notFound();

  const live = m.status === "live" || m.status === "halftime";
  const played = !["scheduled", "postponed", "cancelled"].includes(m.status);
  const [roster, tables, lineupRows] = await Promise.all([
    getRosters([m.homeTeamId, m.awayTeamId].filter(Boolean) as number[]),
    getStandings(m.seasonId),
    db.query.lineups.findMany({ where: eq(lineups.matchId, m.id) }),
  ]);
  const lineupOf = (teamId: number | null) => lineupRows.find((l) => l.teamId === teamId);
  const homeColor = m.homeTeam?.primaryColor ?? "#3f3f46";
  const awayColor = m.awayTeam?.primaryColor ?? "#3f3f46";
  const stage = m.stage === "group" && m.group ? `Group ${m.group.name}` : STAGE_LABEL[m.stage];
  const hasPens = m.homePens != null && m.awayPens != null;
  const homeWon = m.status === "finished" && (m.homeScore > m.awayScore || (m.homeScore === m.awayScore && hasPens && m.homePens! > m.awayPens!));
  const awayWon = m.status === "finished" && (m.awayScore > m.homeScore || (m.homeScore === m.awayScore && hasPens && m.awayPens! > m.homePens!));
  const clock = {
    status: m.status,
    halfLength: m.halfLength,
    firstHalfStartedAt: m.firstHalfStartedAt?.toISOString() ?? null,
    secondHalfStartedAt: m.secondHalfStartedAt?.toISOString() ?? null,
    pausedAt: m.pausedAt?.toISOString() ?? null,
  };
  const now = live ? matchMinute({ ...clock, now: Date.now() }) : null;
  const upcoming = m.status === "scheduled" && m.kickoffAt && !m.timeTbc && m.kickoffAt.getTime() > Date.now();

  const squads = {
    home: roster.filter((p) => p.teamId === m.homeTeamId && p.status !== "banned"),
    away: roster.filter((p) => p.teamId === m.awayTeamId && p.status !== "banned"),
  };
  // A photo is only shown publicly with a signed waiver that allows media use.
  const toCard = (p: (typeof roster)[number]) => ({ id: p.id, firstName: p.firstName, lastName: p.lastName, jerseyNumber: p.jerseyNumber, position: p.position, isCaptain: p.isCaptain, photo: p.waiver?.mediaConsent ? p.photo : null });
  const cards = { home: squads.home.map(toCard), away: squads.away.map(toCard) };
  const goalsFor = (teamId: number | null) => m.events.filter((e) => isGoal(e) && e.teamId === teamId);
  const count = (teamId: number | null, type: string) => m.events.filter((e) => e.teamId === teamId && e.type === type).length;

  // League position, points and form for the "tale of the tape".
  const standing = (teamId: number | null) => {
    for (const t of tables) {
      const i = t.rows.findIndex((r) => r.team.id === teamId);
      if (i >= 0) return { pos: i + 1, group: t.group.name, row: t.rows[i] };
    }
    return null;
  };
  const hs = standing(m.homeTeamId);
  const as_ = standing(m.awayTeamId);

  const shareUrl = `${siteUrl()}/matches/${m.id}`;
  const shareText = played
    ? `${teamName(m.homeTeam, m.homeLabel)} ${m.homeScore}–${m.awayScore} ${teamName(m.awayTeam, m.awayLabel)} · Wise SFL ${shareUrl}`
    : `${teamName(m.homeTeam, m.homeLabel)} vs ${teamName(m.awayTeam, m.awayLabel)} · ${m.kickoffAt ? formatDay(m.kickoffAt) : ""} ${kickoffTime(m)} · Wise SFL ${shareUrl}`;

  return (
    <>
      <AutoRefresh enabled={live || isDue(m)} seconds={live ? 10 : 20} />
      <GoalFlash
        matchId={m.id}
        live={live}
        home={{ name: teamName(m.homeTeam, m.homeLabel), color: homeColor, score: m.homeScore }}
        away={{ name: teamName(m.awayTeam, m.awayLabel), color: awayColor, score: m.awayScore }}
      />

      {/* ───────── Broadcast scoreboard ───────── */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-20 bg-ink" />
        <div
          className="absolute inset-0 -z-10 opacity-60"
          style={{ background: `radial-gradient(ellipse 55% 80% at 0% 60%, ${homeColor}88, transparent 70%), radial-gradient(ellipse 55% 80% at 100% 60%, ${awayColor}88, transparent 70%)` }}
        />
        <div className="hex-bg absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_50%_40%,black,transparent_75%)]" />
        <div className="beam left-[18%] -z-10" aria-hidden />
        <div className="beam beam-r left-[82%] -z-10" aria-hidden />
        {live && <div className="absolute inset-x-0 top-0 h-1 bg-live shadow-[0_0_20px_rgba(255,59,71,.8)]" />}

        <div className="mx-auto max-w-5xl px-4 pb-8 pt-8 sm:px-6 md:pb-12 md:pt-12">
          {/* Broadcast strap */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[.18em] sm:text-xs">
            <span className="rounded-md bg-gold px-2 py-1 text-ink">{stage}</span>
            {m.kickoffAt && <span className="rounded-md bg-white/10 px-2 py-1 text-fg backdrop-blur">{formatDay(m.kickoffAt)}</span>}
            {m.field && <span className="rounded-md bg-white/10 px-2 py-1 text-fg backdrop-blur">{m.field}</span>}
          </div>

          <div id="scoreboard" className="mt-8 grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:mt-10 sm:gap-8">
            <TeamSide team={m.homeTeam} label={m.homeLabel} goals={goalsFor(m.homeTeamId)} dim={awayWon} />
            <div className="flex flex-col items-center pt-2 sm:pt-4">
              {played ? (
                <div className="flex items-center gap-1.5 sm:gap-3" style={{ perspective: 600 }}>
                  <ScoreTile value={m.homeScore} color={homeColor} win={homeWon} />
                  <span className="display text-2xl text-subtle sm:text-5xl">:</span>
                  <ScoreTile value={m.awayScore} color={awayColor} win={awayWon} />
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[.25em] text-muted sm:text-xs">Kick-off</p>
                  <p className="display mt-1 text-4xl text-gold sm:text-7xl">{kickoffTime(m)}</p>
                </div>
              )}
              {hasPens && <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-gold sm:text-sm">Pens {m.homePens}–{m.awayPens}</p>}
              <div className="mt-3">
                {live ? (
                  <span className="pill bg-live py-1 text-sm font-bold text-white shadow-[0_0_24px_rgba(255,59,71,.5)]">
                    <span className="live-dot" style={{ background: "#fff" }} />
                    <LiveClock {...clock} />
                  </span>
                ) : m.status === "finished" ? (
                  <span className="pill bg-white/10 py-1 text-sm font-semibold text-fg">{m.forfeitBy === "both" ? "No-show" : m.forfeitBy ? "Awarded" : "Full time"}</span>
                ) : m.status === "postponed" ? (
                  <span className="pill bg-amber-500/15 py-1 text-sm text-amber-300">Postponed</span>
                ) : m.status === "cancelled" ? (
                  <span className="pill bg-surface-3 py-1 text-sm text-subtle">Cancelled</span>
                ) : null}
              </div>
            </div>
            <TeamSide team={m.awayTeam} label={m.awayLabel} goals={goalsFor(m.awayTeamId)} dim={homeWon} />
          </div>

          {upcoming && (
            <div className="mt-8">
              <Countdown to={m.kickoffAt!.toISOString()} />
            </div>
          )}

          {played && <MatchTrack m={m} minute={m.status === "finished" ? m.halfLength * 2 : (now?.minute ?? 0)} live={live} />}

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {played && (
              <ShareImageButton
                src={`/api/share/result/${m.id}?format=story`}
                filename={`wsfl-${m.id}-${m.homeScore}-${m.awayScore}.png`}
                label={live ? "Share live score" : "Share result"}
                className="btn-ghost btn-sm"
              />
            )}
            <ShareWhatsApp text={shareText} />
            <CopyButton text={shareUrl} />
          </div>
        </div>
      </section>

      {played && (
        <ScoreBug watchId="scoreboard">
          <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-ink/90 py-1.5 pl-2 pr-3 shadow-[0_20px_50px_-10px_rgba(0,0,0,.8)] backdrop-blur-xl">
            <span className="h-6 w-1 rounded-full" style={{ background: homeColor }} />
            <TeamBadge team={m.homeTeam} size={22} />
            <span className="font-display text-sm">{m.homeTeam?.shortName ?? "TBD"}</span>
            <span className="rounded-md bg-white/10 px-2 font-display text-lg tabular-nums">
              {m.homeScore}–{m.awayScore}
            </span>
            <span className="font-display text-sm">{m.awayTeam?.shortName ?? "TBD"}</span>
            <TeamBadge team={m.awayTeam} size={22} />
            <span className="h-6 w-1 rounded-full" style={{ background: awayColor }} />
            <span className={cn("ml-1 text-xs font-bold", live ? "text-live" : "text-muted")}>{live ? <LiveClock {...clock} /> : "FT"}</span>
          </div>
        </ScoreBug>
      )}

      {lineupRows.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
          <h2 className="display mb-4 text-3xl">Lineups</h2>
          <div className="mx-auto grid max-w-lg gap-5 md:max-w-none md:grid-cols-2 lg:gap-6">
            {(["home", "away"] as const).map((side) => {
              const team = side === "home" ? m.homeTeam : m.awayTeam;
              const l = lineupOf(team?.id ?? null);
              return l ? (
                <LineupPitch key={side} team={team} formation={l.formation} starters={l.starters} bench={l.bench} players={cards[side]} events={m.events} />
              ) : (
                <div key={side} className="card grid place-items-center p-6 text-center text-sm text-muted">
                  {team?.name ?? "TBD"}: lineup not announced yet
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="mx-auto grid max-w-5xl gap-8 px-4 pb-6 pt-10 sm:px-6 md:grid-cols-[1.25fr_1fr]">
        {/* ───────── Match feed ───────── */}
        <section>
          <h2 className="display mb-4 text-3xl">{live ? "Live feed" : "Match feed"}</h2>
          <Feed m={m} live={live} played={played} nowLabel={now?.label} />
          {m.status === "finished" && m.forfeitBy && (
            <p className="mt-4 text-sm text-muted">
              {m.forfeitBy === "both"
                ? "Neither team showed up. Recorded as a loss for both, with no points."
                : <>Result awarded 3–0 after {m.forfeitBy === "home" ? m.homeTeam?.name : m.awayTeam?.name} forfeited. Forfeit goals count toward team totals only.</>}
            </p>
          )}
        </section>

        <div className="space-y-8">
          {played && (
            <section>
              <h2 className="display mb-4 text-3xl">Match stats</h2>
              <div className="card space-y-4 p-5">
                <StatBar label="Goals" h={m.homeScore} a={m.awayScore} hc={homeColor} ac={awayColor} />
                <StatBar label="Yellow cards" h={count(m.homeTeamId, "yellow")} a={count(m.awayTeamId, "yellow")} hc={homeColor} ac={awayColor} />
                <StatBar label="Red cards" h={count(m.homeTeamId, "red")} a={count(m.awayTeamId, "red")} hc={homeColor} ac={awayColor} />
              </div>
            </section>
          )}

          {hs && as_ && (
            <section>
              <h2 className="display mb-4 text-3xl">Tale of the tape</h2>
              <div className="card divide-y divide-line/70 px-5">
                <TapeRow label="Position" h={`${ordinal(hs.pos)} · ${hs.group}`} a={`${ordinal(as_.pos)} · ${as_.group}`} />
                <TapeRow label="Points" h={hs.row.points} a={as_.row.points} />
                <TapeRow label="Goal difference" h={signed(hs.row.gd)} a={signed(as_.row.gd)} />
                <TapeRow label="Scored" h={hs.row.gf} a={as_.row.gf} />
                <TapeRow label="Form" h={<FormChips form={hs.row.form} />} a={<FormChips form={as_.row.form} align="end" />} />
              </div>
            </section>
          )}

          <section>
            <h2 className="display mb-4 text-3xl">Squads</h2>
            <div className="grid grid-cols-2 gap-3">
              {(["home", "away"] as const).map((side) => {
                const team = side === "home" ? m.homeTeam : m.awayTeam;
                const color = side === "home" ? homeColor : awayColor;
                return (
                  <div key={side} className="card overflow-hidden">
                    <div className="h-1" style={{ background: color }} />
                    <div className="p-3">
                      <p className="mb-2 truncate px-1 text-xs font-semibold uppercase tracking-wider text-muted">{team?.name ?? "TBD"}</p>
                      <ul className="space-y-0.5 text-sm">
                        {squads[side].map((p) => {
                          const g = m.events.filter((e) => e.playerId === p.id && (e.type === "goal" || e.type === "penalty_goal")).length;
                          const y = m.events.some((e) => e.playerId === p.id && e.type === "yellow");
                          const r = m.events.some((e) => e.playerId === p.id && e.type === "red");
                          return (
                            <li key={p.id} className="flex items-center gap-2 rounded-lg px-1 py-1">
                              <Shirt n={p.jerseyNumber} color={team?.primaryColor ?? "#3f3f46"} trim={team?.secondaryColor ?? "#fff"} />
                              <span className="min-w-0 flex-1 truncate">
                                {p.firstName} {p.lastName}
                                {p.isCaptain && <span className="ml-1 text-[10px] font-bold text-gold">C</span>}
                              </span>
                              {Array.from({ length: g }, (_, i) => (
                                <BallIcon key={i} size={12} className="shrink-0 text-gold" />
                              ))}
                              {y && <CardIcon color="yellow" size={11} />}
                              {r && <CardIcon color="red" size={11} />}
                            </li>
                          );
                        })}
                        {squads[side].length === 0 && <li className="px-1 text-xs text-subtle">Squad TBC</li>}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
            {m.referee && (
              <Link href="/officials" className="mt-4 flex w-fit items-center gap-3 text-sm text-muted hover:text-fg">
                {m.referee.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.referee.photo} alt="" className="size-10 rounded-full object-cover ring-2 ring-line-2" />
                ) : (
                  <span className="grid size-10 place-items-center rounded-full bg-surface-3 text-base" aria-hidden>
                    🟨
                  </span>
                )}
                <span>
                  <span className="block text-[10px] uppercase tracking-widest text-subtle">Referee</span>
                  <span className="font-semibold text-fg">{m.referee.name}</span>
                </span>
              </Link>
            )}
          </section>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-4 sm:px-6">
        <Link href="/matches" className="text-sm text-muted hover:text-fg">
          ← All matches
        </Link>
      </div>
    </>
  );
}

/* ───────────────────────── pieces ───────────────────────── */

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

function TeamSide({ team, label, goals, dim }: { team: Team | null; label: string | null; goals: Ev[]; dim: boolean }) {
  const inner = (
    <>
      <div className="relative mx-auto w-fit">
        <div className="absolute inset-0 -z-10 scale-150 rounded-full blur-2xl" style={{ background: `${team?.primaryColor ?? "#000"}55` }} />
        <TeamBadge team={team} size={64} className="sm:hidden" />
        <TeamBadge team={team} size={112} className="hidden sm:block" />
      </div>
      <p className="display mt-3 text-lg leading-tight sm:mt-4 sm:text-3xl">{team?.name ?? label ?? "TBD"}</p>
      <ul className="mt-2 space-y-0.5 text-[11px] text-muted sm:text-xs">
        {goals.map((g) => (
          <li key={g.id}>
            {g.player ? `${g.player.firstName[0]}. ${g.player.lastName}` : "Goal"} {g.minute != null ? `${g.minute}'` : ""}
            {g.type === "penalty_goal" ? " (P)" : g.type === "own_goal" ? " (OG)" : ""}
          </li>
        ))}
      </ul>
    </>
  );
  const cls = cn("min-w-0 text-center transition", dim && "opacity-60");
  return team ? (
    <Link href={`/teams/${team.id}`} className={cn(cls, "hover:opacity-90")}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Flip-clock style score digit; re-keyed on change so it flips when a goal goes in. */
function ScoreTile({ value, color, win }: { value: number; color: string; win: boolean }) {
  return (
    <div
      key={value}
      className="score-tile relative grid h-20 w-14 place-items-center overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-[#26262e] to-[#0c0c10] shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_20px_40px_-12px_rgba(0,0,0,.8)] sm:h-36 sm:w-28 sm:rounded-2xl"
    >
      <span className="absolute inset-x-0 top-0 h-1 sm:h-1.5" style={{ background: color }} />
      <span className="absolute inset-x-0 top-1/2 h-px bg-black/70" />
      <span className={cn("display text-6xl tabular-nums sm:text-[7.5rem]", win && "text-gold")}>{value}</span>
    </div>
  );
}

/** Timeline bar of the match: goals and cards at their minute, home above, away below. */
function MatchTrack({ m, minute, live }: { m: Detail; minute: number; live: boolean }) {
  const total = m.halfLength * 2;
  const pct = (n: number) => `${(Math.min(Math.max(n, 0), total) / total) * 100}%`;
  const seen = new Map<string, number>();
  const marks = m.events
    .filter((e) => e.minute != null)
    .map((e) => {
      const home = e.teamId === m.homeTeamId;
      const bucket = `${home}-${Math.round(e.minute! / 2)}`;
      const stack = seen.get(bucket) ?? 0;
      seen.set(bucket, stack + 1);
      return { e, home, stack, color: (home ? m.homeTeam?.primaryColor : m.awayTeam?.primaryColor) ?? "#71717a" };
    });
  return (
    <div className="mx-auto mt-10 max-w-3xl" aria-label="Match timeline">
      <div className="relative mx-7 h-28 sm:mx-9">
        {/* rail */}
        <span className="absolute right-full top-1/2 mr-2 -translate-y-1/2 text-[10px] font-semibold text-subtle">0&apos;</span>
        <span className="absolute left-full top-1/2 ml-2 -translate-y-1/2 text-[10px] font-semibold text-subtle">{total}&apos;</span>
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/10" />
        <div
          className={cn("absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full", live ? "bg-gradient-to-r from-gold/40 to-live" : "bg-gradient-to-r from-gold/30 to-gold")}
          style={{ width: pct(minute) }}
        />
        {/* half-time */}
        <div className="absolute left-1/2 top-1/2 h-8 w-px -translate-y-1/2 bg-white/30" />
        <span className="absolute left-1/2 top-[calc(50%+18px)] -translate-x-1/2 text-[10px] font-semibold text-subtle">HT</span>
        {live && <span className="track-head absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-live" style={{ left: pct(minute) }} />}
        {marks.map(({ e, home, stack, color }) => {
          const offset = 14 + stack * 22;
          const style = { left: pct(e.minute!), [home ? "bottom" : "top"]: `calc(50% + ${offset}px)` } as React.CSSProperties;
          const title = `${e.minute}' ${EVENT_LABEL[e.type]}${e.player ? ` – ${e.player.firstName} ${e.player.lastName}` : ""}`;
          return isGoal(e) ? (
            <span key={e.id} title={title} className="absolute grid size-5 -translate-x-1/2 place-items-center rounded-full ring-2 ring-white/70" style={{ ...style, background: color }}>
              <BallIcon size={11} className="text-white drop-shadow" />
            </span>
          ) : (
            <span key={e.id} title={title} className={cn("absolute h-4 w-3 -translate-x-1/2 rounded-[3px] ring-1 ring-black/40", e.type === "red" ? "bg-red-500" : "bg-yellow-300")} style={style} />
          );
        })}
      </div>
    </div>
  );
}

type FeedItem = { kind: "event"; e: Ev; score: string | null } | { kind: "marker"; label: string; key: string };

function Feed({ m, live, played, nowLabel }: { m: Detail; live: boolean; played: boolean; nowLabel?: string }) {
  if (!played) {
    return (
      <div className="card grid place-items-center px-6 py-14 text-center">
        <BallIcon size={28} className="text-subtle" />
        <p className="mt-3 font-semibold">Kick-off {m.kickoffAt ? `${formatDay(m.kickoffAt)} · ${kickoffTime(m)}` : "date TBC"}</p>
        <p className="mt-1 text-sm text-muted">Goals and cards will appear here live, minute by minute.</p>
      </div>
    );
  }
  let h = 0;
  let a = 0;
  const items: FeedItem[] = [{ kind: "marker", label: "Kick-off", key: "ko" }];
  let htPlaced = false;
  const htReached = m.status !== "live" || !!m.secondHalfStartedAt;
  for (const e of m.events) {
    if (!htPlaced && htReached && e.minute != null && e.minute > m.halfLength && m.status !== "halftime") {
      items.push({ kind: "marker", label: "Half-time", key: "ht" });
      htPlaced = true;
    }
    let score: string | null = null;
    if (isGoal(e)) {
      if (e.teamId === m.homeTeamId) h++;
      else a++;
      score = `${h}–${a}`;
    }
    items.push({ kind: "event", e, score });
  }
  if (!htPlaced && (m.status === "halftime" || m.secondHalfStartedAt || m.status === "finished")) items.push({ kind: "marker", label: "Half-time", key: "ht" });
  if (m.status === "finished") items.push({ kind: "marker", label: `Full time · ${m.homeScore}–${m.awayScore}`, key: "ft" });
  if (live) {
    items.reverse();
    items.unshift({ kind: "marker", label: m.status === "halftime" ? "Half-time · live" : `Live now${nowLabel ? ` · ${nowLabel}` : ""}`, key: "now" });
  }

  return (
    <ol className="relative space-y-2">
      <span className="absolute inset-y-2 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-line-2 via-line-2 to-transparent" aria-hidden />
      {items.map((it) => {
        if (it.kind === "marker")
          return (
            <li key={it.key} className="relative flex justify-center py-1">
              <span
                className={cn(
                  "rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[.16em]",
                  it.key === "now" ? "flex items-center gap-2 border-live/50 bg-live/15 text-live" : "border-line-2 bg-surface-2 text-muted",
                )}
              >
                {it.key === "now" && <span className="live-dot" />}
                {it.label}
              </span>
            </li>
          );
        const { e, score } = it;
        const home = e.teamId === m.homeTeamId;
        const color = (home ? m.homeTeam?.primaryColor : m.awayTeam?.primaryColor) ?? "#71717a";
        const goal = isGoal(e);
        const body = (
          <div
            className={cn("min-w-0 rounded-2xl border px-3 py-2.5", goal ? "border-gold/30 bg-gradient-to-b from-gold/10 to-transparent" : "border-line bg-surface", home ? "text-right" : "text-left")}
            style={{ [home ? "borderRightColor" : "borderLeftColor"]: color, [home ? "borderRightWidth" : "borderLeftWidth"]: 3 } as React.CSSProperties}
          >
            <p className={cn("flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.16em]", home ? "justify-end" : "justify-start", goal ? "text-gold" : "text-muted")}>
              {e.type === "yellow" ? <CardIcon color="yellow" size={10} /> : e.type === "red" ? <CardIcon color="red" size={10} /> : <BallIcon size={11} />}
              {EVENT_LABEL[e.type]}
              {score && <span className="rounded bg-gold px-1 text-ink tabular-nums">{score}</span>}
            </p>
            <p className={cn("mt-0.5 truncate", goal ? "display text-lg" : "text-sm font-semibold")}>{e.player ? `${e.player.firstName} ${e.player.lastName}` : "Unknown player"}</p>
            {e.note && <p className="truncate text-xs text-muted">{e.note}</p>}
          </div>
        );
        return (
          <li key={e.id} className="relative grid grid-cols-[1fr_2.75rem_1fr] items-center gap-2">
            <div>{home && body}</div>
            <span className={cn("z-10 mx-auto grid size-11 place-items-center rounded-full border font-display text-base", goal ? "border-gold bg-gold text-ink" : "border-line-2 bg-surface-2 text-fg")}>
              {e.minute != null ? `${e.minute}'` : "–"}
            </span>
            <div>{!home && body}</div>
          </li>
        );
      })}
    </ol>
  );
}

function StatBar({ label, h, a, hc, ac }: { label: string; h: number; a: number; hc: string; ac: string }) {
  const total = h + a;
  const hp = total ? (h / total) * 100 : 50;
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-display text-xl tabular-nums">{h}</span>
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
        <span className="font-display text-xl tabular-nums">{a}</span>
      </div>
      <div className="mt-1.5 flex h-2 gap-1 overflow-hidden rounded-full">
        <div className="rounded-l-full" style={{ width: `${hp}%`, background: total ? hc : "#26262f" }} />
        <div className="flex-1 rounded-r-full" style={{ background: total ? ac : "#26262f" }} />
      </div>
    </div>
  );
}

function TapeRow({ label, h, a }: { label: string; h: React.ReactNode; a: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-3 text-sm">
      <div className="font-semibold">{h}</div>
      <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</div>
      <div className="text-right font-semibold">{a}</div>
    </div>
  );
}

function FormChips({ form, align = "start" }: { form: Form[]; align?: "start" | "end" }) {
  if (!form.length) return <span className="text-subtle">–</span>;
  return (
    <span className={cn("flex gap-1", align === "end" && "justify-end")}>
      {form.slice(-5).map((f, i) => (
        <span key={i} className={cn("grid size-5 place-items-center rounded text-[10px] font-bold text-ink", f === "W" ? "bg-win" : f === "D" ? "bg-draw" : "bg-loss")}>
          {f}
        </span>
      ))}
    </span>
  );
}

/** Little shirt in the team's kit with the squad number. */
function Shirt({ n, color, trim }: { n: number | null; color: string; trim: string }) {
  return (
    <span className="relative grid size-6 shrink-0 place-items-center">
      <svg viewBox="0 0 24 24" className="absolute inset-0" aria-hidden>
        <path d="M8 2 3.5 4.5 1.5 9l3.2 1.6L6 9v13h12V9l1.3 1.6L22.5 9l-2-4.5L16 2c-.6 1.6-2.2 2.6-4 2.6S8.6 3.6 8 2Z" fill={color} stroke={trim} strokeOpacity=".6" strokeWidth="1" />
      </svg>
      <span className="relative mt-1 text-[9px] font-bold" style={{ color: contrastText(color) }}>
        {n ?? ""}
      </span>
    </span>
  );
}
