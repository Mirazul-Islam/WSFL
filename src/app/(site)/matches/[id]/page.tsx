import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BallIcon, CardIcon, InstagramIcon } from "@/components/icons";
import { AutoRefresh, LiveClock } from "@/components/live";
import { TeamBadge } from "@/components/team-badge";
import { LEAGUE, STAGE_LABEL } from "@/lib/league";
import { getMatchDetail, getRosters } from "@/lib/queries";
import { formatDay, formatTime , kickoffTime, kickoffDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const m = await getMatchDetail(Number((await params).id));
  if (!m) return { title: "Match" };
  return { title: `${m.homeTeam?.name ?? m.homeLabel ?? "TBD"} vs ${m.awayTeam?.name ?? m.awayLabel ?? "TBD"}` };
}

export default async function MatchPage({ params }: Params) {
  const id = Number((await params).id);
  if (!Number.isFinite(id)) notFound();
  const m = await getMatchDetail(id);
  if (!m) notFound();

  const live = m.status === "live" || m.status === "halftime";
  const showScore = !["scheduled", "postponed", "cancelled"].includes(m.status);
  const roster = await getRosters([m.homeTeamId, m.awayTeamId].filter(Boolean) as number[]);
  const squads = {
    home: roster.filter((p) => p.teamId === m.homeTeamId && p.status !== "banned"),
    away: roster.filter((p) => p.teamId === m.awayTeamId && p.status !== "banned"),
  };
  const scorers = (teamId: number | null) =>
    m.events.filter((e) => ["goal", "penalty_goal", "own_goal"].includes(e.type) && e.teamId === teamId);

  return (
    <>
      <AutoRefresh enabled={live} seconds={10} />
      <section className="hex-bg relative overflow-hidden border-b border-line">
        {live && <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-live" />}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-[.13]" style={{ background: `linear-gradient(90deg, ${m.homeTeam?.primaryColor ?? "#333"}, transparent)` }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-[.13]" style={{ background: `linear-gradient(270deg, ${m.awayTeam?.primaryColor ?? "#333"}, transparent)` }} />
        <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-14">
          <p className="text-center text-xs font-semibold uppercase tracking-[.2em] text-muted">
            {m.stage === "group" && m.group ? `Group ${m.group.name}` : STAGE_LABEL[m.stage]}
            {m.kickoffAt && ` · ${formatDay(m.kickoffAt)}`}
            {m.field && ` · ${m.field}`}
          </p>
          <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
            <TeamSide team={m.homeTeam} label={m.homeLabel} goals={scorers(m.homeTeamId)} />
            <div className="text-center">
              {showScore ? (
                <p className={cn("display text-6xl tabular-nums sm:text-8xl", live && "text-fg")}>
                  {m.homeScore}
                  <span className="mx-2 text-subtle sm:mx-4">–</span>
                  {m.awayScore}
                </p>
              ) : (
                <p className="display text-5xl text-gold sm:text-6xl">{kickoffTime(m)}</p>
              )}
              {m.homePens != null && m.awayPens != null && (
                <p className="mt-1 text-sm text-muted">
                  Penalties {m.homePens}–{m.awayPens}
                </p>
              )}
              <div className="mt-3 flex justify-center">
                {live ? (
                  <span className="pill bg-live/15 py-1 text-sm text-live">
                    <span className="live-dot" />
                    <LiveClock
                      status={m.status}
                      halfLength={m.halfLength}
                      firstHalfStartedAt={m.firstHalfStartedAt?.toISOString() ?? null}
                      secondHalfStartedAt={m.secondHalfStartedAt?.toISOString() ?? null}
                    />
                  </span>
                ) : m.status === "finished" ? (
                  <span className="pill bg-surface-3 py-1 text-sm text-muted">{m.forfeitBy ? "Awarded (forfeit)" : "Full-time"}</span>
                ) : m.status === "postponed" ? (
                  <span className="pill bg-amber-500/15 py-1 text-sm text-amber-300">Postponed</span>
                ) : m.status === "cancelled" ? (
                  <span className="pill bg-surface-3 py-1 text-sm text-subtle">Cancelled</span>
                ) : (
                  <span className="pill bg-gold/10 py-1 text-sm text-gold">Kick-off</span>
                )}
              </div>
            </div>
            <TeamSide team={m.awayTeam} label={m.awayLabel} goals={scorers(m.awayTeamId)} align="right" />
          </div>
          {(live || m.streamUrl) && (
            <div className="mt-8 flex justify-center">
              <a href={m.streamUrl || LEAGUE.instagramUrl} target="_blank" rel="noreferrer" className="btn-ghost">
                <InstagramIcon size={16} /> Watch the stream
              </a>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-8 px-4 pt-10 sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <section>
          <h2 className="display mb-4 text-3xl">Timeline</h2>
          <div className="card p-2">
            {m.events.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted">{showScore ? "No events recorded." : "Events will appear here once the match kicks off."}</p>}
            <ol className="divide-y divide-line/60">
              {m.events.map((e) => {
                const isHome = e.teamId === m.homeTeamId;
                const name = e.player ? `${e.player.firstName} ${e.player.lastName}` : "Unknown player";
                return (
                  <li key={e.id} className={cn("flex items-center gap-3 px-3 py-3", !isHome && "flex-row-reverse text-right")}>
                    <span className="w-10 shrink-0 text-center font-display text-lg text-gold">{e.minute != null ? `${e.minute}'` : "–"}</span>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-3">
                      {e.type === "yellow" ? <CardIcon color="yellow" /> : e.type === "red" ? <CardIcon color="red" /> : <BallIcon size={16} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{name}</span>
                      <span className="text-xs text-muted">
                        {{ goal: "Goal", penalty_goal: "Penalty goal", own_goal: "Own goal", yellow: "Yellow card", red: "Red card" }[e.type]}
                        {e.note ? ` · ${e.note}` : ""}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          {m.status === "finished" && m.forfeitBy && (
            <p className="mt-4 text-sm text-muted">
              Result awarded 3–0 after {m.forfeitBy === "home" ? m.homeTeam?.name : m.awayTeam?.name} forfeited. Forfeit goals count toward team totals only.
            </p>
          )}
        </section>
        <section>
          <h2 className="display mb-4 text-3xl">Squads</h2>
          <div className="grid grid-cols-2 gap-3">
            {(["home", "away"] as const).map((side) => (
              <div key={side} className="card p-3">
                <p className="mb-2 truncate px-1 text-xs font-semibold uppercase tracking-wider text-muted">
                  {(side === "home" ? m.homeTeam?.name : m.awayTeam?.name) ?? "TBD"}
                </p>
                <ul className="space-y-1 text-sm">
                  {squads[side].map((p) => (
                    <li key={p.id} className="flex items-center gap-2 rounded-lg px-1 py-1">
                      <span className="w-6 text-right font-display text-muted">{p.jerseyNumber ?? ""}</span>
                      <span className="truncate">
                        {p.firstName} {p.lastName}
                      </span>
                      {p.isCaptain && <span className="text-[10px] font-bold text-gold">C</span>}
                      {p.position === "GK" && <span className="text-[10px] font-bold text-muted">GK</span>}
                    </li>
                  ))}
                  {squads[side].length === 0 && <li className="px-1 text-xs text-subtle">Squad TBC</li>}
                </ul>
              </div>
            ))}
          </div>
          {m.referee && <p className="mt-4 text-sm text-muted">Referee: {m.referee.name}</p>}
        </section>
      </div>
    </>
  );
}

function TeamSide({
  team,
  label,
  goals,
  align = "left",
}: {
  team: import("@/db/schema").Team | null;
  label: string | null;
  goals: { id: number; minute: number | null; type: string; player: { firstName: string; lastName: string } | null }[];
  align?: "left" | "right";
}) {
  const inner = (
    <>
      <TeamBadge team={team} size={88} className="mx-auto" />
      <p className="display mt-4 text-xl sm:text-3xl">{team?.name ?? label ?? "TBD"}</p>
      <ul className="mt-2 space-y-0.5 text-xs text-muted">
        {goals.map((g) => (
          <li key={g.id}>
            {g.player ? `${g.player.firstName[0]}. ${g.player.lastName}` : "Goal"} {g.minute != null ? `${g.minute}'` : ""}
            {g.type === "penalty_goal" ? " (P)" : g.type === "own_goal" ? " (OG)" : ""}
          </li>
        ))}
      </ul>
    </>
  );
  void align;
  return team ? (
    <Link href={`/teams/${team.id}`} className="text-center hover:opacity-90">
      {inner}
    </Link>
  ) : (
    <div className="text-center">{inner}</div>
  );
}
