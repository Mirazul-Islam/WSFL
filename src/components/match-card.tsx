import Link from "next/link";
import type { MatchWithTeams } from "@/lib/queries";
import { STAGE_LABEL } from "@/lib/league";
import { formatShortDay, formatTime , kickoffTime, kickoffDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { LiveClock } from "./live";
import { TeamBadge } from "./team-badge";

export function StatusPill({ m }: { m: MatchWithTeams }) {
  if (m.status === "live" || m.status === "halftime")
    return (
      <span className="pill bg-live/15 text-live">
        <span className="live-dot" />
        <LiveClock
          status={m.status}
          halfLength={m.halfLength}
          firstHalfStartedAt={m.firstHalfStartedAt?.toISOString() ?? null}
          secondHalfStartedAt={m.secondHalfStartedAt?.toISOString() ?? null}
              pausedAt={m.pausedAt?.toISOString() ?? null}
        />
      </span>
    );
  if (m.status === "finished") return <span className="pill bg-surface-3 text-muted">{m.forfeitBy ? "Forfeit" : "FT"}</span>;
  if (m.status === "postponed") return <span className="pill bg-amber-500/15 text-amber-300">Postponed</span>;
  if (m.status === "cancelled") return <span className="pill bg-surface-3 text-subtle">Cancelled</span>;
  return <span className="pill bg-gold/10 text-gold">{kickoffTime(m)}</span>;
}

function TeamLine({ m, side }: { m: MatchWithTeams; side: "home" | "away" }) {
  const team = side === "home" ? m.homeTeam : m.awayTeam;
  const label = side === "home" ? m.homeLabel : m.awayLabel;
  const score = side === "home" ? m.homeScore : m.awayScore;
  const other = side === "home" ? m.awayScore : m.homeScore;
  const pens = side === "home" ? m.homePens : m.awayPens;
  const showScore = m.status !== "scheduled" && m.status !== "postponed" && m.status !== "cancelled";
  const lost = m.status === "finished" && (score < other || (score === other && pens != null && pens < ((side === "home" ? m.awayPens : m.homePens) ?? 0)));
  return (
    <div className={cn("flex items-center gap-3", lost && "opacity-55")}>
      <TeamBadge team={team} size={26} />
      <span className="min-w-0 flex-1 truncate font-semibold">{team?.name ?? label ?? "TBD"}</span>
      {showScore && (
        <span className="font-display text-xl tabular-nums">
          {score}
          {pens != null && <span className="ml-1 text-xs text-muted">({pens})</span>}
        </span>
      )}
    </div>
  );
}

export function MatchCard({ m, showDate = false }: { m: MatchWithTeams; showDate?: boolean }) {
  const live = m.status === "live" || m.status === "halftime";
  return (
    <Link
      href={`/matches/${m.id}`}
      className={cn(
        "card group block p-4 transition hover:border-line-2 hover:bg-surface-2",
        live && "border-live/40 shadow-[0_0_0_1px_rgba(255,59,71,.15),0_10px_40px_-10px_rgba(255,59,71,.35)]",
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-wider text-subtle">
        <span className="truncate">
          {showDate && m.kickoffAt ? `${formatShortDay(m.kickoffAt)} · ` : ""}
          {m.stage === "group" && m.groupName ? `Group ${m.groupName}` : STAGE_LABEL[m.stage]}
          {m.field ? ` · ${m.field}` : ""}
        </span>
        <StatusPill m={m} />
      </div>
      <div className="space-y-2.5">
        <TeamLine m={m} side="home" />
        <TeamLine m={m} side="away" />
      </div>
    </Link>
  );
}

/** Wide, single-line row for fixture lists. */
export function MatchRow({ m }: { m: MatchWithTeams }) {
  const showScore = m.status !== "scheduled" && m.status !== "postponed" && m.status !== "cancelled";
  const live = m.status === "live" || m.status === "halftime";
  return (
    <Link
      href={`/matches/${m.id}`}
      className={cn(
        "grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-transparent px-3 py-3.5 transition hover:border-line hover:bg-surface-2 sm:px-4",
        live && "border-live/30 bg-live/5",
      )}
    >
      <div className="flex min-w-0 items-center justify-end gap-3 text-right">
        <span className="truncate font-semibold">{m.homeTeam?.name ?? m.homeLabel ?? "TBD"}</span>
        <TeamBadge team={m.homeTeam} size={28} />
      </div>
      <div className="flex min-w-[92px] flex-col items-center">
        {showScore ? (
          <span className={cn("font-display text-2xl tabular-nums tracking-wider", live && "text-live")}>
            {m.homeScore}
            <span className="mx-1.5 text-subtle">–</span>
            {m.awayScore}
          </span>
        ) : (
          <span className="rounded-lg bg-surface-3 px-2.5 py-1 font-display text-lg tracking-wider">{kickoffTime(m)}</span>
        )}
        <span className="mt-1">
          {showScore ? <StatusPill m={m} /> : <span className="text-[10px] uppercase tracking-wider text-subtle">{m.stage === "group" && m.groupName ? `Group ${m.groupName}` : STAGE_LABEL[m.stage]}</span>}
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <TeamBadge team={m.awayTeam} size={28} />
        <span className="truncate font-semibold">{m.awayTeam?.name ?? m.awayLabel ?? "TBD"}</span>
      </div>
    </Link>
  );
}
