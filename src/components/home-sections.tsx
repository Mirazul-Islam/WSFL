import Link from "next/link";
import type { MatchWithTeams, StandingRow } from "@/lib/queries";
import { STAGE_LABEL } from "@/lib/league";
import { formatShortDay, kickoffTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { StatusPill } from "./match-card";
import { TeamBadge } from "./team-badge";

const isLive = (m: MatchWithTeams) => m.status === "live" || m.status === "halftime";
const shown = (m: MatchWithTeams) => m.status !== "scheduled" && m.status !== "postponed" && m.status !== "cancelled";
const name = (m: MatchWithTeams, side: "home" | "away") =>
  side === "home" ? (m.homeTeam?.name ?? m.homeLabel ?? "TBD") : (m.awayTeam?.name ?? m.awayLabel ?? "TBD");
const short = (m: MatchWithTeams, side: "home" | "away") => {
  const t = side === "home" ? m.homeTeam : m.awayTeam;
  return t?.shortName || name(m, side);
};

/* ───────────── Matchday board: the BMO Centre's fields, side by side ───────────── */

export function MatchdayBoard({ matches }: { matches: MatchWithTeams[] }) {
  const byField = new Map<string, MatchWithTeams[]>();
  for (const m of matches) {
    const f = m.field || "Main pitch";
    byField.set(f, [...(byField.get(f) ?? []), m]);
  }
  const fields = [...byField.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));

  return (
    <div className={cn("grid gap-4", fields.length >= 3 ? "lg:grid-cols-3" : fields.length === 2 ? "md:grid-cols-2" : "")}>
      {fields.map(([field, list]) => {
        const live = list.some(isLive);
        const num = field.match(/\d+/)?.[0];
        return (
          <div
            key={field}
            className={cn(
              "overflow-hidden rounded-2xl border bg-surface",
              live ? "border-live/50 shadow-[0_0_0_1px_rgba(255,59,71,.2),0_20px_60px_-20px_rgba(255,59,71,.45)]" : "border-line",
            )}
          >
            {/* Pitch */}
            <div className="relative h-28 overflow-hidden bg-[repeating-linear-gradient(90deg,#0d2417_0_28px,#10291b_28px_56px)]">
              <div className="absolute inset-3 rounded-md border border-white/20" />
              <div className="absolute inset-y-3 left-1/2 w-px bg-white/20" />
              <div className="absolute left-1/2 top-1/2 size-14 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20" />
              <div className="absolute left-3 top-1/2 h-12 w-6 -translate-y-1/2 border border-l-0 border-white/20" />
              <div className="absolute right-3 top-1/2 h-12 w-6 -translate-y-1/2 border border-r-0 border-white/20" />
              <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
              <div className="absolute bottom-2 left-4 flex items-end gap-2">
                <span className="display text-5xl leading-none text-white">{num ?? "•"}</span>
                <span className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">{num ? "Field" : field}</span>
              </div>
              {live && (
                <span className="pill absolute right-3 top-3 bg-live text-white">
                  <span className="live-dot" style={{ background: "#fff" }} /> On now
                </span>
              )}
            </div>
            <ul className="divide-y divide-line">
              {list.map((m) => (
                <li key={m.id}>
                  <Link href={`/matches/${m.id}`} className={cn("flex items-center gap-3 px-4 py-3 transition hover:bg-surface-2", isLive(m) && "bg-live/[0.06]")}>
                    <span className="w-[4.5rem] shrink-0">
                      <StatusPill m={m} />
                    </span>
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <TeamBadge team={m.homeTeam} size={22} />
                      <span className="truncate text-sm font-semibold">{short(m, "home")}</span>
                    </span>
                    <span className={cn("font-display text-lg tabular-nums", shown(m) ? "text-fg" : "text-subtle")}>
                      {shown(m) ? `${m.homeScore}–${m.awayScore}` : "v"}
                    </span>
                    <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
                      <span className="truncate text-right text-sm font-semibold">{short(m, "away")}</span>
                      <TeamBadge team={m.awayTeam} size={22} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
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

/* ───────────── "If it ended today" bracket ───────────── */

type Slot = { label: string; team: StandingRow["team"] | null };

export function ProjectedBracket({
  groups,
  semis,
  final,
}: {
  groups: { name: string; rows: StandingRow[] }[];
  semis: MatchWithTeams[];
  final: MatchWithTeams | undefined;
}) {
  if (groups.length !== 2) return null;
  const [a, b] = groups;
  const seed = (g: typeof a, pos: number): Slot => ({ label: `${g.name}${pos}`, team: g.rows[pos - 1]?.team ?? null });
  const confirmed = semis.some((m) => m.homeTeamId && m.awayTeamId);
  const ties: { title: string; home: Slot; away: Slot; m?: MatchWithTeams }[] = [
    { title: "Semi-final 1", home: seed(a, 1), away: seed(b, 2), m: semis[0] },
    { title: "Semi-final 2", home: seed(a, 2), away: seed(b, 1), m: semis[1] },
  ].map((t) =>
    confirmed && t.m
      ? { ...t, home: { label: t.home.label, team: t.m.homeTeam }, away: { label: t.away.label, team: t.m.awayTeam } }
      : t,
  );

  const SlotRow = ({ s }: { s: Slot }) => (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className="w-7 shrink-0 font-display text-sm text-gold">{s.label}</span>
      <TeamBadge team={s.team} size={22} />
      <span className="truncate text-sm font-semibold">{s.team?.name ?? "TBD"}</span>
    </div>
  );

  return (
    <div className="card relative overflow-hidden p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-gold/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">{confirmed ? "The knockouts" : "If the table ended today"}</p>
        <span className="text-[11px] uppercase tracking-wider text-subtle">{confirmed ? "Confirmed" : "Projected · updates live"}</span>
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
                <SlotRow s={t.home} />
                <SlotRow s={t.away} />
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
            {final && (final.homeTeam || final.awayTeam) ? (
              <p className="display text-3xl leading-tight">
                {final.homeTeam?.name ?? "TBD"}
                <span className="block text-base text-subtle">v</span>
                {final.awayTeam?.name ?? "TBD"}
              </p>
            ) : (
              <p className="display text-3xl leading-tight">
                Winner SF1
                <span className="block text-base text-subtle">v</span>
                Winner SF2
              </p>
            )}
            <p className="text-xs text-muted">{final?.kickoffAt ? `${formatShortDay(final.kickoffAt)} · Trophy + $1,000` : "Trophy + $1,000"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
