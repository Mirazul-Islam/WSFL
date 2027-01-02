import Link from "next/link";
import type { Metadata } from "next";
import { BallIcon, CardIcon } from "@/components/icons";
import { kitStyle } from "@/components/sticker";
import { TeamBadge } from "@/components/team-badge";
import { getActiveSeason, getMatches, getPlayerStats, getTeams } from "@/lib/public-data";
import { type MatchWithTeams, type PlayerStat } from "@/lib/queries";
import { formatShortDay } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Stats", description: "The Golden Boot race, team records and discipline." };

const rankOf = (list: { goals: number }[], goals: number) => 1 + list.filter((s) => s.goals > goals).length;

export default async function StatsPage() {
  const season = await getActiveSeason();
  const [stats, matchList, teamList] = season ? await Promise.all([getPlayerStats(season.id), getMatches(season.id), getTeams(season.id)]) : [null, [], []];
  const scorers = stats?.scorers ?? [];
  const discipline = stats?.discipline ?? [];

  const played = matchList.filter((m) => m.status === "finished" && m.stage !== "friendly" && m.homeTeam && m.awayTeam);
  const realGames = played.filter((m) => !m.forfeitBy);
  const goals = played.reduce((n, m) => n + m.homeScore + m.awayScore, 0);
  const top = scorers[0]?.goals ?? 0;
  const leaders = scorers.filter((s) => s.goals === top && top > 0);

  // Per-club numbers over every competitive result.
  const clubs = teamList.map((t) => {
    const ms = played.filter((m) => m.homeTeamId === t.id || m.awayTeamId === t.id);
    const f = (m: MatchWithTeams) => (m.homeTeamId === t.id ? m.homeScore : m.awayScore);
    const a = (m: MatchWithTeams) => (m.homeTeamId === t.id ? m.awayScore : m.homeScore);
    const cards = discipline.filter((d) => d.team.id === t.id).reduce((n, d) => n + d.yellows + d.reds * 3, 0);
    return { team: t, p: ms.length, gf: ms.reduce((n, m) => n + f(m), 0), ga: ms.reduce((n, m) => n + a(m), 0), cs: ms.filter((m) => a(m) === 0).length, cards };
  });
  const active = clubs.filter((c) => c.p > 0);
  const pick = <T,>(list: T[], score: (x: T) => number) => [...list].sort((x, y) => score(y) - score(x))[0];
  const biggest = pick(realGames, (m) => Math.abs(m.homeScore - m.awayScore) * 100 + m.homeScore + m.awayScore);
  const thriller = pick(realGames, (m) => (m.homeScore + m.awayScore) * 100 - Math.abs(m.homeScore - m.awayScore));
  const attack = pick(active, (c) => c.gf / c.p);
  const defence = pick(active, (c) => -c.ga / c.p);
  const sheets = pick(active, (c) => c.cs);
  const cleanest = pick(active, (c) => -c.cards);
  const maxClubGoals = Math.max(1, ...clubs.map((c) => c.gf));

  return (
    <>
      {/* ───────── Hero: the Golden Boot ───────── */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_110%,rgba(255,194,26,0.22),transparent_55%)]" />
        <div className="hex-bg absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_40%_40%,black,transparent_75%)]" />
        <div className="beam left-[70%] -z-10" aria-hidden />
        <div className="mx-auto grid max-w-7xl items-end gap-8 px-4 pb-10 pt-10 sm:px-6 md:pb-14 md:pt-16 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow">{season ? `${season.name} · ${season.label}` : "Stats"}</p>
            <h1 className="display mt-3 text-[clamp(3rem,12vw,6.5rem)] leading-[0.9]">
              The <span className="foil-text">Golden Boot</span>
            </h1>
            <p className="mt-4 max-w-lg text-muted">Every goal, every card, every record of the edition. Updated the moment a referee logs it.</p>
            <dl className="mt-7 grid max-w-md grid-cols-3 overflow-hidden rounded-2xl border border-line bg-surface/70 text-center backdrop-blur">
              {[
                ["Goals", goals],
                ["Per game", played.length ? (goals / played.length).toFixed(1) : "–"],
                ["Scorers", scorers.length],
              ].map(([l, v]) => (
                <div key={l} className="flex flex-col-reverse border-r border-line px-2 py-4 last:border-r-0">
                  <dt className="text-[10px] uppercase tracking-widest text-subtle">{l}</dt>
                  <dd className="display text-3xl text-gold sm:text-4xl">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Leader spotlight */}
          {leaders.length ? (
            <div className="grid gap-3">
              {leaders.slice(0, 3).map((s) => (
                <LeaderCard key={s.playerId} s={s} joint={leaders.length > 1} />
              ))}
              {leaders.length > 3 && <p className="text-sm text-muted">+{leaders.length - 3} more level on {top}</p>}
            </div>
          ) : (
            <div className="card-back grid aspect-[16/9] place-items-center rounded-3xl border border-gold/30 p-8 text-center">
              <div>
                <BallIcon size={36} className="mx-auto text-gold" />
                <p className="display mt-3 text-3xl">Boot up for grabs</p>
                <p className="mt-1 text-sm text-muted">The first goal of the edition takes the lead.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 pt-10 sm:px-6">
        {/* ───────── The race ───────── */}
        <section>
          <SectionTitle eyebrow="Top scorers" title="The race" />
          {scorers.length ? (
            <ol className="space-y-2">
              {scorers.slice(0, 15).map((s, i) => {
                const rank = rankOf(scorers, s.goals);
                const tied = scorers.filter((x) => x.goals === s.goals).length > 1;
                return (
                  <li key={s.playerId} className="relative grid grid-cols-[2.5rem_1fr] items-center gap-2 sm:grid-cols-[3rem_15rem_1fr]">
                    <span className={cn("text-center font-display text-xl", rank === 1 ? "text-gold" : "text-muted")}>
                      {i > 0 && scorers[i - 1].goals === s.goals ? "" : `${tied ? "=" : ""}${rank}`}
                    </span>
                    <div className="flex min-w-0 items-center gap-2.5 sm:col-auto">
                      <PlayerFace s={s} size={36} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{s.name}</p>
                        <Link href={`/teams/${s.team.id}`} className="flex items-center gap-1 text-xs text-muted hover:text-fg">
                          <TeamBadge team={s.team} size={12} /> <span className="truncate">{s.team.name}</span>
                        </Link>
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center gap-3 pl-[2.75rem] sm:col-span-1 sm:pl-0">
                      <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-white/[.04]">
                        <div
                          className="grow-bar flex h-full items-center justify-end gap-0.5 rounded-lg pr-1.5 ring-1 ring-inset ring-white/10"
                          style={{ width: `${(s.goals / top) * 100}%`, background: `linear-gradient(90deg, ${s.team.primaryColor}33, ${s.team.primaryColor})` }}
                        >
                          {s.goals <= 12 &&
                            Array.from({ length: s.goals }, (_, k) => <BallIcon key={k} size={13} className="shrink-0 text-white drop-shadow" />)}
                        </div>
                      </div>
                      <span className={cn("w-8 text-right font-display text-2xl tabular-nums", rank === 1 && "text-gold")}>{s.goals}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <Empty text="No goals yet. The race starts with the first kick-off." />
          )}
        </section>

        {/* ───────── Records ───────── */}
        <section>
          <SectionTitle eyebrow="Edition records" title="Record book" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Record label="Biggest win" value={biggest ? `${biggest.homeScore}–${biggest.awayScore}` : "–"} match={biggest} />
            <Record label="Highest-scoring game" value={thriller ? `${thriller.homeScore + thriller.awayScore} goals` : "–"} match={thriller} />
            <Record label="Best attack" value={attack ? `${(attack.gf / attack.p).toFixed(1)} / game` : "–"} club={attack?.team} sub={attack ? `${attack.gf} goals in ${attack.p}` : undefined} />
            <Record label="Best defence" value={defence ? `${(defence.ga / defence.p).toFixed(1)} conceded` : "–"} club={defence?.team} sub={defence ? `per game, ${defence.p} played` : undefined} />
            <Record label="Most clean sheets" value={sheets && sheets.cs ? String(sheets.cs) : "–"} club={sheets && sheets.cs ? sheets.team : undefined} />
            <Record label="Fair play" value={cleanest ? (cleanest.cards ? `${cleanest.cards} pts` : "No cards") : "–"} club={cleanest?.team} sub="Fewest card points (yellow 1, red 3)" />
          </div>
        </section>

        <div className="grid gap-12 lg:grid-cols-2">
          {/* ───────── Goals by club ───────── */}
          <section>
            <SectionTitle eyebrow="Firepower" title="Goals by club" />
            <div className="card space-y-3 p-5">
              {[...clubs]
                .sort((a, b) => b.gf - a.gf || a.team.name.localeCompare(b.team.name))
                .map((c) => (
                  <Link key={c.team.id} href={`/teams/${c.team.id}`} className="group grid grid-cols-[1.5rem_8rem_1fr_2rem] items-center gap-2.5 sm:grid-cols-[1.5rem_11rem_1fr_2rem]">
                    <TeamBadge team={c.team} size={22} />
                    <span className="truncate text-sm font-semibold group-hover:text-gold">{c.team.name}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-white/[.05]">
                      <span className="grow-bar block h-full rounded-full" style={{ width: `${(c.gf / maxClubGoals) * 100}%`, background: c.team.primaryColor }} />
                    </span>
                    <span className="text-right font-display text-lg tabular-nums">{c.gf}</span>
                  </Link>
                ))}
              {clubs.length === 0 && <p className="text-sm text-muted">Teams will appear here once announced.</p>}
            </div>
          </section>

          {/* ───────── Discipline ───────── */}
          <section>
            <SectionTitle eyebrow="Referee's notebook" title="Discipline" />
            {discipline.length ? (
              <div className="card divide-y divide-line">
                {discipline.slice(0, 12).map((d) => (
                  <div key={d.playerId} className="flex items-center gap-3 px-4 py-3">
                    <PlayerFace s={d} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{d.name}</p>
                      <p className="flex items-center gap-1 truncate text-xs text-muted">
                        <TeamBadge team={d.team} size={12} /> {d.team.name}
                      </p>
                    </div>
                    <span className="flex items-center gap-1">
                      {Array.from({ length: d.yellows }, (_, i) => (
                        <CardIcon key={`y${i}`} color="yellow" size={13} />
                      ))}
                      {Array.from({ length: d.reds }, (_, i) => (
                        <CardIcon key={`r${i}`} color="red" size={13} />
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <Empty text="A clean edition so far. Long may it last." />
            )}
            <p className="mt-3 text-xs text-subtle">
              A red card or two yellows in one match means a suspension; the referee decides how long. See the <Link href="/rules#rules" className="underline hover:text-fg">rules</Link>.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-5">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="display mt-1 text-4xl">{title}</h2>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="card px-6 py-12 text-center text-sm text-muted">{text}</div>;
}

function PlayerFace({ s, size }: { s: Pick<PlayerStat, "name" | "photo" | "team">; size: number }) {
  if (s.photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={s.photo} alt="" className="shrink-0 rounded-full object-cover ring-2" style={{ width: size, height: size, ["--tw-ring-color" as string]: s.team.primaryColor }} />;
  return (
    <span
      className="kit grid shrink-0 place-items-center rounded-full font-display text-white ring-1 ring-white/20"
      style={{ ...kitStyle(s.team), width: size, height: size, fontSize: size * 0.38 }}
    >
      {s.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)}
    </span>
  );
}

function LeaderCard({ s, joint }: { s: PlayerStat; joint: boolean }) {
  return (
    <div className="gold-frame rounded-[26px] p-[2px] shadow-[0_40px_100px_-40px_rgba(255,194,26,.55)]">
      <div className={cn("relative flex items-center gap-5 overflow-hidden rounded-[24px]", joint ? "px-5 py-4" : "p-5 sm:p-6")}>
        <div className="kit absolute inset-0" style={kitStyle(s.team)} />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/20" />
        <div className="relative">
          <PlayerFace s={s} size={joint ? 56 : 84} />
        </div>
        <div className="relative min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[.22em] text-gold">{joint ? "Joint leader" : "Leads the Golden Boot"}</p>
          <p className="display mt-1 truncate text-2xl text-white sm:text-3xl">{s.name}</p>
          <p className="flex items-center gap-1.5 truncate text-xs text-white/70">
            <TeamBadge team={s.team} size={14} /> {s.team.name}
          </p>
        </div>
        <div className="relative text-right">
          <p className="display text-6xl leading-none text-gold sm:text-7xl">{s.goals}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">Goals</p>
        </div>
      </div>
    </div>
  );
}

function Record({
  label,
  value,
  sub,
  club,
  match,
}: {
  label: string;
  value: string;
  sub?: string;
  club?: MatchWithTeams["homeTeam"];
  match?: MatchWithTeams;
}) {
  const inner = (
    <>
      <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-subtle">{label}</p>
      <p className="display mt-2 text-3xl text-gold sm:text-4xl">{value}</p>
      {match ? (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <TeamBadge team={match.homeTeam} size={14} /> {match.homeTeam?.shortName} v {match.awayTeam?.shortName} <TeamBadge team={match.awayTeam} size={14} />
          {match.kickoffAt && <span className="text-subtle">· {formatShortDay(match.kickoffAt)}</span>}
        </p>
      ) : club ? (
        <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-muted">
          <TeamBadge team={club} size={14} /> <span className="truncate">{club.name}</span>
          {sub && <span className="hidden text-subtle sm:inline">· {sub}</span>}
        </p>
      ) : (
        <p className="mt-2 text-xs text-subtle">{sub ?? "Waiting for results"}</p>
      )}
    </>
  );
  const cls = "card relative block overflow-hidden p-4 transition hover:border-line-2 sm:p-5";
  return match ? (
    <Link href={`/matches/${match.id}`} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
