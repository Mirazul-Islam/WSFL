import Link from "next/link";
import type { MatchWithTeams } from "@/lib/queries";
import { STAGE_LABEL } from "@/lib/league";
import { formatShortDay, kickoffTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { LiveClock } from "./live";
import { TeamBadge } from "./team-badge";

const isLive = (m: MatchWithTeams) => m.status === "live" || m.status === "halftime";
const shown = (m: MatchWithTeams) => m.status !== "scheduled" && m.status !== "postponed" && m.status !== "cancelled";
const name = (m: MatchWithTeams, side: "home" | "away") =>
  side === "home" ? (m.homeTeam?.name ?? m.homeLabel ?? "TBD") : (m.awayTeam?.name ?? m.awayLabel ?? "TBD");
const short = (m: MatchWithTeams, side: "home" | "away") => {
  const t = side === "home" ? m.homeTeam : m.awayTeam;
  return t?.shortName || name(m, side);
};

/* ───────────── Matchday board: tonight's matchups at the BMO Centre ───────────── */

export function MatchdayBoard({ matches }: { matches: MatchWithTeams[] }) {
  const list = [...matches].sort(
    (a, b) => (a.kickoffAt?.getTime() ?? 0) - (b.kickoffAt?.getTime() ?? 0) || (a.field ?? "").localeCompare(b.field ?? "", undefined, { numeric: true }),
  );
  const big = list.length === 1;
  return (
    <div className={cn("grid gap-5", list.length >= 3 ? "md:grid-cols-2 xl:grid-cols-3" : list.length === 2 ? "md:grid-cols-2" : "")}>
      {list.map((m) => (
        <MatchupCard key={m.id} m={m} big={big} />
      ))}
    </div>
  );
}

function MatchupCard({ m, big }: { m: MatchWithTeams; big: boolean }) {
  const live = isLive(m);
  const home = m.homeTeam?.primaryColor ?? "#ffc21a";
  const away = m.awayTeam?.primaryColor ?? "#ffc21a";
  const stage = m.stage === "group" && m.groupName ? `Group ${m.groupName}` : STAGE_LABEL[m.stage];
  return (
    <Link
      href={`/matches/${m.id}`}
      className={cn(
        "group relative isolate block overflow-hidden rounded-3xl border transition duration-300 hover:-translate-y-0.5",
        live
          ? "border-live/60 shadow-[0_0_0_1px_rgba(255,59,71,.25),0_24px_70px_-24px_rgba(255,59,71,.55)]"
          : "border-white/10 hover:border-gold/50 hover:shadow-[0_24px_70px_-30px_rgba(255,194,26,.45)]",
      )}
    >
      {/* Turf, pitch markings and each team's colours lighting their half */}
      <div className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(90deg,#0b1f13_0_44px,#0e2618_44px_88px)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-35" aria-hidden>
        <div className="absolute inset-4 rounded-lg border border-white/50" />
        <div className="absolute inset-y-4 left-1/2 w-px bg-white/50" />
        <div className={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50", big ? "size-40" : "size-28")} />
        <div className="absolute left-4 top-1/2 h-1/2 w-[12%] -translate-y-1/2 border border-l-0 border-white/50" />
        <div className="absolute right-4 top-1/2 h-1/2 w-[12%] -translate-y-1/2 border border-r-0 border-white/50" />
      </div>
      <div
        className="absolute inset-0 -z-10 opacity-80 transition duration-500 group-hover:opacity-100"
        style={{ background: `radial-gradient(circle at 8% 62%, ${home}66, transparent 42%), radial-gradient(circle at 92% 62%, ${away}66, transparent 42%)` }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/15 to-black/75" />

      <div className="flex items-center justify-between gap-2 px-5 pt-4">
        <span className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
            {m.field ?? "BMO Centre"}
          </span>
          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-white/65">{stage}</span>
        </span>
        {live ? (
          <span className="pill bg-live text-white">
            <span className="live-dot" style={{ background: "#fff" }} />
            <LiveClock
              status={m.status}
              halfLength={m.halfLength}
              firstHalfStartedAt={m.firstHalfStartedAt?.toISOString() ?? null}
              secondHalfStartedAt={m.secondHalfStartedAt?.toISOString() ?? null}
              pausedAt={m.pausedAt?.toISOString() ?? null}
            />
          </span>
        ) : m.status === "finished" ? (
          <span className="pill bg-black/55 text-white/85">Full time</span>
        ) : m.status === "postponed" || m.status === "cancelled" ? (
          <span className="pill bg-black/55 text-amber-300">{m.status}</span>
        ) : null}
      </div>

      <div className={cn("grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:gap-3 sm:px-5", big ? "pb-12 pt-8 sm:pb-14 sm:pt-10" : "pb-8 pt-6")}>
        <Side m={m} side="home" big={big} />
        <div className="text-center">
          {shown(m) ? (
            <p className={cn("display tabular-nums text-white drop-shadow-[0_4px_18px_rgba(0,0,0,.6)]", big ? "text-5xl sm:text-7xl lg:text-8xl" : "text-4xl sm:text-5xl")}>
              {m.homeScore}
              <span className="mx-1.5 text-white/35">–</span>
              {m.awayScore}
            </p>
          ) : (
            <>
              <p className={cn("display text-gold drop-shadow-[0_4px_18px_rgba(0,0,0,.6)]", big ? "text-4xl sm:text-6xl lg:text-7xl" : "text-3xl sm:text-4xl")}>{kickoffTime(m)}</p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">Kick-off</p>
            </>
          )}
        </div>
        <Side m={m} side="away" big={big} />
      </div>
    </Link>
  );
}

function Side({ m, side, big }: { m: MatchWithTeams; side: "home" | "away"; big: boolean }) {
  const team = side === "home" ? m.homeTeam : m.awayTeam;
  return (
    <div className="flex min-w-0 flex-col items-center gap-3 text-center">
      <span className="drop-shadow-[0_10px_24px_rgba(0,0,0,.55)] transition duration-300 group-hover:scale-105">
        <TeamBadge team={team} size={big ? 52 : 46} className="sm:hidden" />
        <TeamBadge team={team} size={big ? 96 : 64} className="hidden sm:block" />
      </span>
      <span className={cn("line-clamp-3 break-words font-semibold leading-tight text-white sm:line-clamp-2", big ? "text-sm sm:text-2xl" : "text-sm sm:text-base")}>{name(m, side)}</span>
    </div>
  );
}

/* ───────────── Broadcast ticker ───────────── */

export function Ticker({ results, upcoming }: { results: MatchWithTeams[]; upcoming: MatchWithTeams[] }) {
  const items = [
    ...results.map((m) => ({ id: m.id, tag: "FT", text: `${short(m, "home")} ${m.homeScore}–${m.awayScore} ${short(m, "away")}`, live: false })),
    ...upcoming.map((m) => ({
      id: m.id,
      tag: isLive(m) ? "LIVE" : m.kickoffAt ? `${formatShortDay(m.kickoffAt)} · ${kickoffTime(m)}` : "TBC",
      text: isLive(m) ? `${short(m, "home")} ${m.homeScore}–${m.awayScore} ${short(m, "away")}` : `${short(m, "home")} v ${short(m, "away")}`,
      live: isLive(m),
    })),
  ];
  if (items.length === 0) return null;
  const loop = [...items, ...items];
  return (
    <div className="ticker relative overflow-hidden border-y border-line bg-surface/80">
      <div className="absolute inset-y-0 left-0 z-10 flex items-center bg-gold px-4 font-display text-sm uppercase tracking-wider text-ink">
        Wise SFL
      </div>
      <div className="ticker-track flex w-max gap-10 py-3 pl-32" style={{ ["--ticker-duration" as string]: `${Math.max(25, items.length * 5)}s` }}>
        {loop.map((it, i) => (
          <Link key={`${it.id}-${i}`} href={`/matches/${it.id}`} className="flex shrink-0 items-center gap-3 text-sm hover:text-gold" tabIndex={i >= items.length ? -1 : undefined}>
            <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider", it.live ? "bg-live text-white" : it.tag === "FT" ? "bg-surface-3 text-muted" : "bg-gold/15 text-gold")}>
              {it.tag}
            </span>
            <span className="font-semibold uppercase tracking-wide">{it.text}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Road to the final ───────────── */

type Slot = { label: string; team: MatchWithTeams["homeTeam"] };

/** Semi-finals and final as scheduled. Teams show as TBD until they are actually confirmed (no projections). */
export function KnockoutBracket({ semis, final }: { semis: MatchWithTeams[]; final: MatchWithTeams | undefined }) {
  const ordered = [...semis].sort((a, b) => (a.kickoffAt?.getTime() ?? 0) - (b.kickoffAt?.getTime() ?? 0));
  const ties = [
    { title: "Semi-final 1", seeds: ["A1", "B2"], m: ordered[0] },
    { title: "Semi-final 2", seeds: ["A2", "B1"], m: ordered[1] },
  ];
  const decided = ties.some((t) => t.m?.homeTeam || t.m?.awayTeam);

  const SlotRow = ({ s }: { s: Slot }) => (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className="w-7 shrink-0 font-display text-sm text-gold">{s.label}</span>
      <TeamBadge team={s.team} size={22} />
      <span className={cn("truncate text-sm font-semibold", !s.team && "text-subtle")}>{s.team?.name ?? "TBD"}</span>
    </div>
  );

  return (
    <div className="card relative overflow-hidden p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-gold/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">Road to the final</p>
        <span className="text-[11px] uppercase tracking-wider text-subtle">{decided ? "Semi-finalists confirmed" : "Decided after the group stage"}</span>
      </div>
      <div className="relative mt-5 grid items-center gap-4 md:grid-cols-[1.3fr_auto_1fr]">
        <div className="space-y-4">
          {ties.map((t) => (
            <div key={t.title}>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">
                {t.title}
                {t.m?.kickoffAt ? ` · ${formatShortDay(t.m.kickoffAt)}` : ""}
              </p>
              <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-2">
                <SlotRow s={{ label: t.seeds[0], team: t.m?.homeTeam ?? null }} />
                <SlotRow s={{ label: t.seeds[1], team: t.m?.awayTeam ?? null }} />
              </div>
            </div>
          ))}
        </div>
        <div className="hidden h-40 w-10 md:block">
          <svg viewBox="0 0 40 160" className="h-full w-full text-gold/50" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M0 40h20v80H0M20 80h20" />
          </svg>
        </div>
        <div className="gold-frame rounded-2xl p-[2px]">
          <div className="card-back flex flex-col items-center gap-2 rounded-[14px] px-6 py-8 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">{STAGE_LABEL.final}</p>
            <p className="display text-3xl leading-tight">
              {final?.homeTeam?.name ?? "TBD"}
              <span className="block text-base text-subtle">v</span>
              {final?.awayTeam?.name ?? "TBD"}
            </p>
            <p className="text-xs text-muted">{final?.kickoffAt ? `${formatShortDay(final.kickoffAt)} · Trophy + $1,000` : "Trophy + $1,000"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
