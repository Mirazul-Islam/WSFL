"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { RaceRow } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { TeamBadge } from "./team-badge";

const ROW = 64;
const CUT = 34;
const formColor = { W: "bg-win", D: "bg-draw", L: "bg-loss" } as const;

/**
 * Group table as a race: rows are absolutely positioned and slide to their place.
 * On load they start where they stood before the latest matchday (or in the official table while
 * games are live) and race to the current order; later refreshes animate the same way.
 */
export function RaceTable({ rows, qualifiers, cutLabel = "Semi-final line" }: { rows: RaceRow[]; qualifiers: number; cutLabel?: string }) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setSettled(true);
    const t = setTimeout(() => setSettled(true), 450);
    return () => clearTimeout(t);
  }, []);

  const hasCut = qualifiers > 0 && rows.length > qualifiers;
  const top = (pos: number) => pos * ROW + (hasCut && pos >= qualifiers ? CUT : 0);
  const maxPts = Math.max(1, ...rows.map((r) => r.points));
  const line = rows[qualifiers - 1];

  return (
    <div>
      {/* Column heads */}
      <div className="grid grid-cols-[2.75rem_1fr_2rem_2.5rem_3rem] items-center gap-1 border-b border-line px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-subtle sm:grid-cols-[3rem_1fr_2.25rem_2.25rem_2.25rem_2.25rem_2.75rem_3.25rem_7.5rem] sm:px-4">
        <span className="text-center">#</span>
        <span>Team</span>
        <span className="text-center">P</span>
        <span className="hidden text-center sm:block">W</span>
        <span className="hidden text-center sm:block">D</span>
        <span className="hidden text-center sm:block">L</span>
        <span className="text-center">GD</span>
        <span className="text-center">Pts</span>
        <span className="hidden sm:block">Form</span>
      </div>

      <div className="relative" style={{ height: top(rows.length - 1) + ROW }}>
        {hasCut && (
          <div className="absolute inset-x-0 flex items-center gap-3 px-3 sm:px-4" style={{ top: qualifiers * ROW, height: CUT }}>
            <span className="h-px flex-1 border-t border-dashed border-gold/60" />
            <span className="text-[10px] font-bold uppercase tracking-[.2em] text-gold">{cutLabel}</span>
            <span className="h-px flex-1 border-t border-dashed border-gold/60" />
          </div>
        )}

        {rows.map((r, idx) => {
          const pos = settled ? r.pos : r.prevPos;
          const moved = r.prevPos - r.pos;
          const qualifies = r.pos < qualifiers;
          const gap = !qualifies && line ? line.points - r.points : 0;
          return (
            <div
              key={r.team.id}
              className="absolute inset-x-0 transition-transform duration-[1400ms] ease-[cubic-bezier(.65,0,.25,1)]"
              style={{ height: ROW, transform: `translateY(${top(pos)}px)`, transitionDelay: `${idx * 70}ms` }}
            >
              <div
                className={cn(
                  "relative mx-1.5 flex h-[calc(100%-6px)] items-center overflow-hidden rounded-xl border sm:mx-2",
                  r.live ? "border-live/50 bg-live/[.06]" : qualifies ? "border-gold/20 bg-surface-2" : "border-line/60 bg-surface",
                )}
              >
                {/* Points "race" bar in the team's colour */}
                <span
                  className="absolute inset-y-0 left-0 transition-[width] delay-300 duration-[1600ms] ease-out"
                  style={{
                    width: settled ? `${Math.max(4, (r.points / maxPts) * 100)}%` : "0%",
                    background: `linear-gradient(90deg, ${r.team.primaryColor}00 20%, ${r.team.primaryColor}2a)`,
                    boxShadow: `inset -2px 0 0 ${r.team.primaryColor}aa`,
                  }}
                  aria-hidden
                />
                <span className="absolute inset-y-2 left-0 w-1 rounded-r" style={{ background: qualifies ? "var(--color-gold)" : "transparent" }} />

                <div className="relative grid w-full grid-cols-[2.75rem_1fr_2rem_2.5rem_3rem] items-center gap-1 px-1.5 sm:grid-cols-[3rem_1fr_2.25rem_2.25rem_2.25rem_2.25rem_2.75rem_3.25rem_7.5rem] sm:px-2">
                  <span className="flex flex-col items-center leading-none">
                    <span className={cn("font-display text-xl", qualifies ? "text-fg" : "text-muted")}>{r.pos + 1}</span>
                    {moved !== 0 && (
                      <span className={cn("mt-0.5 text-[10px] font-bold", moved > 0 ? "text-win" : "text-loss")}>
                        {moved > 0 ? "▲" : "▼"}
                        {Math.abs(moved)}
                      </span>
                    )}
                  </span>

                  <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                    <TeamBadge team={r.team} size={24} className="sm:hidden" />
                    <TeamBadge team={r.team} size={30} className="hidden sm:block" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <Link href={`/teams/${r.team.id}`} className="truncate text-sm font-semibold hover:text-gold sm:text-base">
                          {r.team.name}
                        </Link>
                        {r.tag === "Q" && <span className="shrink-0 rounded bg-gold px-1 text-[9px] font-bold text-ink" title="Through to the semi-finals">Q</span>}
                        {r.tag === "E" && <span className="shrink-0 rounded bg-surface-3 px-1 text-[9px] font-bold text-subtle" title="Can no longer qualify">OUT</span>}
                        {r.bonus > 0 && <span className="shrink-0 rounded bg-win/15 px-1 text-[10px] font-bold text-green-300" title={`${r.bonus} extra point(s) awarded`}>+{r.bonus}</span>}
                        {r.deducted > 0 && <span className="shrink-0 rounded bg-loss/15 px-1 text-[10px] font-bold text-red-300" title={`${r.deducted} point(s) deducted`}>−{r.deducted}</span>}
                      </span>
                      {r.live ? (
                        <Link href={`/matches/${r.live.matchId}`} className="flex items-center gap-1.5 text-[11px] font-semibold text-live">
                          <span className="live-dot" />
                          {r.live.score} v {r.live.opponent}
                        </Link>
                      ) : (
                        <span className="block truncate text-[11px] text-subtle">
                          {qualifies ? (r.tag === "Q" ? "Through" : "Semi-final spot") : gap > 0 ? `${gap} pt${gap === 1 ? "" : "s"} off the line` : gap === 0 && line ? "Level on points" : ""}
                          {r.remaining > 0 && <span className="hidden sm:inline"> · {r.remaining} to play</span>}
                        </span>
                      )}
                    </span>
                  </div>

                  <span className="text-center text-sm tabular-nums text-muted">{r.played}</span>
                  <span className="hidden text-center text-sm tabular-nums text-muted sm:block">{r.won}</span>
                  <span className="hidden text-center text-sm tabular-nums text-muted sm:block">{r.drawn}</span>
                  <span className="hidden text-center text-sm tabular-nums text-muted sm:block">{r.lost}</span>
                  <span className="text-center text-sm tabular-nums text-muted">{r.gd > 0 ? `+${r.gd}` : r.gd}</span>
                  <span className={cn("text-center font-display text-2xl tabular-nums", qualifies && "text-gold")}>{r.points}</span>
                  <span className="hidden gap-1 sm:flex">
                    {Array.from({ length: 5 }, (_, i) => {
                      const f = r.form[i];
                      return (
                        <span key={i} title={f} className={cn("grid size-5 place-items-center rounded-full text-[9px] font-bold text-ink", f ? formColor[f] : "bg-surface-3")}>
                          {f ?? ""}
                        </span>
                      );
                    })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
