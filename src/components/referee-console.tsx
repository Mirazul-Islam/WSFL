"use client";

import { OFFLINE_MSG, safely } from "@/lib/net";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { addMatchEvent, matchControl, removeMatchEvent, removeMatchEvents, savePenalties, saveReport, type Control } from "@/app/referee/actions";
import type { EventType } from "@/db/schema";
import { matchMinute } from "@/lib/match-clock";
import { cn, contrastText } from "@/lib/utils";
import { BallIcon, CardIcon } from "./icons";

export type ConsolePlayer = { id: number; name: string; number: number | null; position: string | null; waiver: boolean; status: string; captain: boolean };
export type ConsoleTeam = { id: number; name: string; shortName: string; color: string; players: ConsolePlayer[] } | null;
export type ConsoleEvent = {
  id: number;
  type: EventType;
  teamId: number;
  playerId: number | null;
  playerName: string | null;
  playerTeamId: number | null;
  minute: number | null;
  note: string | null;
};
export type ConsoleMatch = {
  id: number;
  status: string;
  stage: string;
  halfLength: number;
  firstHalfStartedAt: string | null;
  secondHalfStartedAt: string | null;
  pausedAt: string | null;
  homeScore: number;
  awayScore: number;
  homePens: number | null;
  awayPens: number | null;
  report: string | null;
  home: ConsoleTeam;
  away: ConsoleTeam;
  events: ConsoleEvent[];
};

type Side = "home" | "away";
type Action = "goal" | "yellow" | "red";
const EVENT_LABEL: Record<EventType, string> = { goal: "Goal", penalty_goal: "Penalty goal", own_goal: "Own goal", yellow: "Yellow card", red: "Red card" };
const isGoal = (t: EventType) => t === "goal" || t === "penalty_goal" || t === "own_goal";
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function RefereeConsole({ m, isAdmin }: { m: ConsoleMatch; isAdmin: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: number[]; key: number } | null>(null);
  const [sheet, setSheet] = useState<Action | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    const r = setInterval(() => router.refresh(), 15000); // pick up changes made on another device
    return () => {
      clearInterval(id);
      clearInterval(r);
    };
  }, [router]);

  const live = m.status === "live" || m.status === "halftime";
  const paused = m.status === "live" && !!m.pausedAt;
  useWakeLock(live);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(t);
  }, [toast]);

  // Clock: time into the current half, frozen while stopped.
  const half = m.secondHalfStartedAt ? 2 : 1;
  const halfStart = m.status === "live" ? (m.secondHalfStartedAt ?? m.firstHalfStartedAt) : null;
  const effNow = m.pausedAt ? Date.parse(m.pausedAt) : now;
  const secs = halfStart ? Math.max(0, Math.floor((effNow - Date.parse(halfStart)) / 1000)) : 0;
  const regulation = m.halfLength * 60;
  const minute = matchMinute({ ...m, now }) ?? null;

  const run = (fn: () => Promise<{ ok?: string; error?: string; undo?: number[] } | void>, label?: string) =>
    start(async () => {
      const r = await safely(fn);
      // A lost connection doesn't mean it wasn't saved: the reply may be what got lost.
      if (r?.error) setError(r.error === OFFLINE_MSG ? "The connection dropped. Check the match events below to see if it was saved before you try again." : r.error);
      else {
        setError(null);
        const extra = r?.ok?.startsWith("Recorded.") ? r.ok.slice(9).trim() : "";
        if (label) setToast({ text: extra ? `${label}. ${extra}` : label, undo: r?.undo, key: Date.now() });
      }
      router.refresh();
    });

  const control = (c: Control, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    navigator.vibrate?.(30);
    run(() => matchControl(m.id, c));
  };

  const knockout = !["group", "crossover", "friendly"].includes(m.stage);
  const statusText =
    m.status === "scheduled" ? "Not started" : m.status === "halftime" ? "Half-time" : m.status === "finished" ? "Full time" : paused ? "Clock stopped" : `${half === 1 ? "1st" : "2nd"} half`;
  const steps = ["Kick-off", "1st half", "Half-time", "2nd half", "Full time"];
  const step = m.status === "scheduled" ? 0 : m.status === "finished" ? 4 : m.status === "halftime" ? 2 : half === 2 ? 3 : 1;

  return (
    <div className="mx-auto max-w-xl space-y-4 pb-28">
      {/* ───────── Scoreboard ───────── */}
      <div className={cn("sticky top-14 z-30 overflow-hidden rounded-3xl border bg-ink/95 backdrop-blur-xl lg:top-4", paused ? "border-amber-400/50" : m.status === "live" ? "border-live/50" : m.status === "halftime" ? "border-gold/40" : "border-line")}>
        <div className="flex items-center justify-between px-4 pt-3 text-[11px] font-bold uppercase tracking-[.16em]">
          <span className={cn("flex items-center gap-2", paused ? "text-amber-300" : m.status === "live" ? "text-live" : m.status === "halftime" ? "text-gold" : "text-muted")}>
            {m.status === "live" && !paused && <span className="live-dot" />}
            {paused && <span className="size-2 rounded-sm bg-amber-300" />}
            {statusText}
          </span>
          <span className="flex gap-1" aria-label={`Stage: ${steps[step]}`}>
            {steps.map((s, i) => (
              <span key={s} title={s} className={cn("h-1.5 rounded-full transition-all", i === step ? "w-5 bg-gold" : i < step ? "w-1.5 bg-gold/50" : "w-1.5 bg-white/15")} />
            ))}
          </span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 pb-2 pt-3">
          <TeamName t={m.home} />
          <div className="display px-1 text-6xl tabular-nums sm:text-7xl">
            {m.homeScore}
            <span className="mx-1.5 text-subtle">–</span>
            {m.awayScore}
          </div>
          <TeamName t={m.away} />
        </div>
        {m.homePens != null && m.awayPens != null && <p className="-mt-1 pb-1 text-center text-xs font-semibold text-gold">Pens {m.homePens}–{m.awayPens}</p>}
        <div className="flex items-end justify-center gap-3 border-t border-white/5 bg-white/[.03] px-4 py-2.5">
          {m.status === "live" ? (
            <>
              <span className={cn("font-mono text-4xl font-bold tabular-nums tracking-tight", paused ? "animate-pulse text-amber-300" : "text-fg")}>{mmss(Math.min(secs, regulation))}</span>
              {secs > regulation && <span className="pb-1 font-mono text-xl font-bold tabular-nums text-live">+{mmss(secs - regulation)}</span>}
              <span className="pb-1.5 text-xs font-semibold text-muted">{minute?.label} · {m.halfLength}&apos; halves</span>
            </>
          ) : (
            <span className="py-1.5 text-sm font-semibold text-muted">
              {m.status === "scheduled" ? `${m.halfLength}-minute halves` : m.status === "halftime" ? "Teams off. Start the 2nd half when ready." : "Result is in the table."}
            </span>
          )}
        </div>
      </div>

      {/* ───────── Clock controls ───────── */}
      <div className="grid grid-cols-2 gap-2">
        {m.status === "scheduled" && (
          <Big className="col-span-2" tone="gold" onClick={() => control("start1")} disabled={pending}>
            <PlayIcon /> Kick off
          </Big>
        )}
        {m.status === "live" && (
          <>
            {paused ? (
              <Big tone="gold" onClick={() => control("resume")} disabled={pending}>
                <PlayIcon /> Resume
              </Big>
            ) : (
              <Big tone="amber" onClick={() => control("pause")} disabled={pending}>
                <PauseIcon /> Stop clock
              </Big>
            )}
            {half === 1 ? (
              <Big tone="ghost" onClick={() => control("halftime", "Blow for half-time?")} disabled={pending}>
                <WhistleIcon /> Half-time
              </Big>
            ) : (
              <Big tone="ghost" onClick={() => control("fulltime", "End the match? The result goes straight into the table.")} disabled={pending}>
                <WhistleIcon /> Full time
              </Big>
            )}
          </>
        )}
        {m.status === "halftime" && (
          <Big className="col-span-2" tone="gold" onClick={() => control("start2")} disabled={pending}>
            <PlayIcon /> Start 2nd half
          </Big>
        )}
        {m.status === "finished" && (
          <>
            <Big className={isAdmin ? "" : "col-span-2"} tone="ghost" onClick={() => control("reopen", "Reopen this match to make changes? The clock comes back stopped.")} disabled={pending}>
              ↺ Reopen
            </Big>
            {isAdmin && (
              <Big tone="danger" onClick={() => control("reset", "Reset the match to not started and DELETE all events?")} disabled={pending}>
                Reset match
              </Big>
            )}
          </>
        )}
      </div>

      {error && <p className="rounded-2xl bg-loss/15 px-4 py-3 text-sm text-red-300">{error}</p>}

      {/* ───────── Event pad ───────── */}
      {m.status !== "scheduled" ? (
        <div className="grid grid-cols-3 gap-2">
          <PadButton onClick={() => setSheet("goal")} disabled={pending} className="bg-gold text-ink shadow-[0_16px_40px_-16px_rgba(255,194,26,.8)]">
            <BallIcon size={30} />
            Goal
          </PadButton>
          <PadButton onClick={() => setSheet("yellow")} disabled={pending} className="bg-yellow-300 text-ink">
            <span className="h-8 w-6 rounded-[4px] bg-ink/15 ring-2 ring-ink/30" />
            Yellow
          </PadButton>
          <PadButton onClick={() => setSheet("red")} disabled={pending} className="bg-red-500 text-white">
            <span className="h-8 w-6 rounded-[4px] bg-white/20 ring-2 ring-white/40" />
            Red
          </PadButton>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">Goal and card buttons appear after kick-off.</p>
      )}

      {/* ───────── Events ───────── */}
      <div className="card overflow-hidden">
        <p className="flex items-center justify-between border-b border-line px-4 py-3 text-sm font-semibold">
          Match events <span className="text-xs font-normal text-muted">{m.events.length}</span>
        </p>
        <ul className="divide-y divide-line">
          {[...m.events].reverse().map((e) => {
            const credited = e.teamId === m.home?.id ? m.home : m.away;
            const playerTeam = e.playerTeamId === m.home?.id ? m.home : e.playerTeamId === m.away?.id ? m.away : credited;
            return (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="w-10 font-display text-xl text-gold">{e.minute ?? "–"}&apos;</span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-3">
                  {e.type === "yellow" ? <CardIcon color="yellow" /> : e.type === "red" ? <CardIcon color="red" /> : <BallIcon size={16} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{e.playerName ?? "Unknown player"}</span>
                  <span className="flex items-center gap-1.5 text-xs text-muted">
                    <span className="size-2 rounded-full" style={{ background: (isGoal(e.type) ? credited : playerTeam)?.color }} />
                    {EVENT_LABEL[e.type]} · {(isGoal(e.type) ? credited : playerTeam)?.shortName}
                    {e.note ? ` · ${e.note}` : ""}
                  </span>
                </span>
                <button
                  disabled={pending}
                  className="btn-ghost btn-sm"
                  onClick={() => window.confirm(`Remove this ${EVENT_LABEL[e.type].toLowerCase()}?`) && run(() => removeMatchEvent(e.id), "Removed")}
                >
                  Undo
                </button>
              </li>
            );
          })}
          {m.events.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">No goals or cards yet.</li>}
        </ul>
      </div>

      {knockout && m.status !== "scheduled" && <Penalties m={m} onSave={(h, a) => run(() => savePenalties(m.id, h, a), "Shoot-out saved")} pending={pending} />}
      <ReportBox initial={m.report ?? ""} pending={pending} onSave={(t) => run(() => saveReport(m.id, t), "Report saved")} />

      {sheet && (
        <EventSheet
          action={sheet}
          m={m}
          defaultMinute={minute?.minute ?? null}
          onClose={() => setSheet(null)}
          onRecord={(input, label) => {
            setSheet(null);
            navigator.vibrate?.(input.type === "red" ? [60, 40, 60] : 40);
            run(() => addMatchEvent(m.id, input), label);
          }}
        />
      )}

      {toast && (
        <div key={toast.key} className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
          <div className="flex w-full max-w-xl items-center gap-3 rounded-2xl border border-white/10 bg-surface-2/95 px-4 py-3 shadow-[0_20px_60px_-10px_rgba(0,0,0,.9)] backdrop-blur-xl">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-win/20 text-win">✓</span>
            <span className="min-w-0 flex-1 text-sm font-semibold">{toast.text}</span>
            {toast.undo?.length ? (
              <button
                className="btn-ghost btn-sm shrink-0"
                disabled={pending}
                onClick={() => {
                  const ids = toast.undo!;
                  setToast(null);
                  run(() => removeMatchEvents(ids), "Undone");
                }}
              >
                Undo
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Event sheet: team → player ───────────────────────── */

function EventSheet({
  action,
  m,
  defaultMinute,
  onClose,
  onRecord,
}: {
  action: Action;
  m: ConsoleMatch;
  defaultMinute: number | null;
  onClose: () => void;
  onRecord: (input: { type: EventType; side: Side; playerId: number | null; minute: number | null; seenYellows?: number }, label: string) => void;
}) {
  const [side, setSide] = useState<Side | null>(null);
  const [kind, setKind] = useState<"goal" | "penalty_goal" | "own_goal">("goal");
  const [minute, setMinute] = useState(defaultMinute?.toString() ?? "");
  const min = minute === "" ? null : Number(minute);
  const sheetRef = useRef<HTMLDivElement>(null);
  /** Cards need a second, deliberate tap: the player picked, waiting for confirmation. */
  const [pick, setPick] = useState<{ p: ConsolePlayer | null } | null>(null);
  // Each step replaces the last one under the same finger, so a double tap on a team used to land on a player
  // and record a card for them. Ignore taps for a moment after the sheet opens or moves on a step.
  const [shownAt, setShownAt] = useState(() => Date.now());
  const settled = () => Date.now() - shownAt > 500;
  const go = (fn: () => void) => {
    if (!settled()) return;
    fn();
    setShownAt(Date.now());
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const type: EventType = action === "goal" ? kind : action;
  // For an own goal the team chosen is the one that benefits; the player comes from the other side.
  const playerSide: Side | null = side && type === "own_goal" ? (side === "home" ? "away" : "home") : side;
  const team = side ? (side === "home" ? m.home : m.away) : null;
  const playerTeam = playerSide ? (playerSide === "home" ? m.home : m.away) : null;
  const title = action === "goal" ? "Goal" : action === "yellow" ? "Yellow card" : "Red card";
  const accent = action === "goal" ? "bg-gold text-ink" : action === "yellow" ? "bg-yellow-300 text-ink" : "bg-red-500 text-white";

  const record = (p: ConsolePlayer | null) => {
    if (!playerSide) return;
    const who = p ? p.name : "Unknown player";
    const label = `${EVENT_LABEL[type]} · ${who}${min != null ? ` ${min}'` : ""}${type === "own_goal" ? ` (for ${team?.shortName})` : ""}`;
    onRecord({ type, side: playerSide, playerId: p?.id ?? null, minute: min, seenYellows: p ? cards(p.id).y : undefined }, label);
  };

  const cards = (pid: number) => ({
    y: m.events.filter((e) => e.playerId === pid && e.type === "yellow").length,
    r: m.events.some((e) => e.playerId === pid && e.type === "red"),
    g: m.events.filter((e) => e.playerId === pid && (e.type === "goal" || e.type === "penalty_goal")).length,
  });
  const choose = (p: ConsolePlayer | null) => {
    if (!settled()) return;
    if (action === "goal") record(p);
    else go(() => setPick({ p }));
  };
  const sorted = [...(playerTeam?.players ?? [])].sort((a, b) => (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        ref={sheetRef}
        role="dialog"
        aria-label={title}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-surface sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          {side && (
            <button className="btn-ghost btn-sm" onClick={() => (pick ? setPick(null) : setSide(null))} aria-label={pick ? "Back to players" : "Back to team"}>
              ←
            </button>
          )}
          <span className={cn("rounded-lg px-2.5 py-1 font-display text-lg", accent)}>{title}</span>
          <span className="min-w-0 flex-1 truncate text-sm text-muted">{side ? (type === "own_goal" ? `Own goal by ${playerTeam?.shortName}` : team?.name) : "Which team?"}</span>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-muted">
            Min
            <input
              value={minute}
              onChange={(e) => setMinute(e.target.value.replace(/\D/g, "").slice(0, 3))}
              inputMode="numeric"
              className="input w-14 px-1.5 py-1.5 text-center text-base font-bold text-fg"
            />
          </label>
          <button className="btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {!side ? (
          <div className="grid gap-3 p-4">
            {action === "goal" && <p className="text-center text-xs font-semibold uppercase tracking-wider text-subtle">Which team scored?</p>}
            {action !== "goal" && <p className="text-center text-xs font-semibold uppercase tracking-wider text-subtle">Which team is the player on?</p>}
            {(["home", "away"] as const).map((s) => {
              const t = s === "home" ? m.home : m.away;
              if (!t) return null;
              return (
                <button
                  key={s}
                  onClick={() => go(() => setSide(s))}
                  className="flex items-center gap-4 rounded-2xl px-5 py-5 text-left transition active:scale-[.98]"
                  style={{ background: t.color, color: contrastText(t.color) }}
                >
                  <span className="display text-4xl">{t.shortName}</span>
                  <span className="min-w-0 flex-1 truncate text-lg font-semibold opacity-90">{t.name}</span>
                  <span className="display text-4xl opacity-80">{s === "home" ? m.homeScore : m.awayScore}</span>
                </button>
              );
            })}
          </div>
        ) : pick ? (
          <div className="grid gap-4 p-5 text-center">
            <span className={cn("mx-auto h-20 w-14 -rotate-6 rounded-lg shadow-lg", action === "yellow" ? "bg-yellow-300" : "bg-red-500")} aria-hidden />
            <div>
              <p className="display text-3xl">
                {pick.p?.number != null && <span className="text-muted">#{pick.p.number} </span>}
                {pick.p?.name ?? "Unknown player"}
              </p>
              <p className="mt-1 text-sm text-muted">
                {playerTeam?.name}
                {min != null && ` · ${min}'`}
              </p>
            </div>
            {action === "yellow" && pick.p && cards(pick.p.id).y >= 1 && (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300">
                Already on a yellow. This is the second one: it becomes a RED card and the player is suspended.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost h-16 text-base" onClick={() => setPick(null)}>
                Cancel
              </button>
              <button className={cn("h-16 rounded-xl text-base font-bold transition active:scale-[.98]", accent)} onClick={() => settled() && record(pick.p)}>
                Give {action} card
              </button>
            </div>
          </div>
        ) : (
          <>
            {action === "goal" && (
              <div className="grid grid-cols-3 gap-1 border-b border-line p-2">
                {(["goal", "penalty_goal", "own_goal"] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => setKind(k)}
                    className={cn("rounded-xl py-2.5 text-sm font-semibold transition", kind === k ? "bg-gold text-ink" : "text-muted hover:bg-surface-2")}
                  >
                    {k === "goal" ? "Goal" : k === "penalty_goal" ? "Penalty" : "Own goal"}
                  </button>
                ))}
              </div>
            )}
            {type === "own_goal" && (
              <p className="bg-surface-2 px-4 py-2 text-center text-xs text-muted">
                Pick the {playerTeam?.shortName} player who put it in. It counts for {team?.shortName}.
              </p>
            )}
            <div className="grid flex-1 grid-cols-3 gap-2 overflow-y-auto p-3 sm:grid-cols-4">
              {sorted.map((p) => {
                const c = cards(p.id);
                const off = c.r || p.status === "suspended";
                const second = action === "yellow" && c.y >= 1;
                return (
                  <button
                    key={p.id}
                    onClick={() => choose(p)}
                    disabled={off && action !== "red"}
                    className={cn(
                      "relative flex aspect-square flex-col items-center justify-center rounded-2xl border border-white/10 bg-surface-2 p-1.5 text-center transition active:scale-95 disabled:opacity-35",
                      second && "border-red-500/60",
                    )}
                  >
                    <span className="display text-4xl leading-none" style={{ color: readable(playerTeam?.color) }}>
                      {p.number ?? "–"}
                    </span>
                    <span className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-tight">{p.name}</span>
                    <span className="absolute right-1.5 top-1.5 flex gap-0.5">
                      {Array.from({ length: c.y }, (_, i) => (
                        <span key={i} className="h-3 w-2 rounded-[2px] bg-yellow-300" />
                      ))}
                      {c.r && <span className="h-3 w-2 rounded-[2px] bg-red-500" />}
                    </span>
                    {c.g > 0 && (
                      <span className="absolute left-1.5 top-1.5 flex items-center gap-0.5 text-[10px] font-bold text-gold">
                        <BallIcon size={10} />
                        {c.g > 1 ? c.g : ""}
                      </span>
                    )}
                    {p.captain && <span className="absolute bottom-1 left-1.5 text-[9px] font-bold text-gold">C</span>}
                    {!p.waiver && <span className="absolute bottom-1 right-1.5 size-1.5 rounded-full bg-amber-400" title="Waiver not signed" />}
                    {second && <span className="absolute inset-x-1 bottom-1 rounded bg-red-500/90 text-[9px] font-bold text-white">2nd = RED</span>}
                    {off && action !== "red" && <span className="absolute inset-x-1 bottom-1 rounded bg-black/70 text-[9px] font-bold text-red-300">{c.r ? "SENT OFF" : "SUSPENDED"}</span>}
                  </button>
                );
              })}
              <button
                onClick={() => choose(null)}
                className="flex aspect-square flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 p-2 text-center text-xs font-semibold text-muted active:scale-95"
              >
                <span className="display text-3xl text-subtle">?</span>
                Unknown player
              </button>
            </div>
            <p className="border-t border-line px-4 py-2 text-center text-[11px] text-subtle">
              {action === "goal" ? "Tap a player to record it straight away. You can undo it from the message that pops up." : "Tap the player. You confirm the card on the next screen."}
              {sorted.some((p) => !p.waiver) && " Amber dot = waiver not signed."}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── small pieces ───────────────────────── */

/** Team colour for text on the dark sheet; near-black kits fall back to white. */
function readable(hex?: string) {
  const h = (hex ?? "").replace("#", "");
  if (h.length < 6) return "#fff";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 70 ? "#fff" : `#${h}`;
}

function TeamName({ t }: { t: ConsoleTeam }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 text-center">
      <span className="h-1.5 w-10 rounded-full" style={{ background: t?.color ?? "#333" }} />
      <span className="display text-3xl leading-none">{t?.shortName ?? "TBD"}</span>
      <span className="w-full truncate text-[11px] text-muted">{t?.name}</span>
    </div>
  );
}

function Big({ children, onClick, disabled, tone, className }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; tone: "gold" | "ghost" | "danger" | "amber"; className?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-16 items-center justify-center gap-2.5 rounded-2xl text-lg font-bold transition active:scale-[.98] disabled:opacity-50",
        tone === "gold" && "bg-gold text-ink",
        tone === "ghost" && "border border-line-2 bg-surface-2 text-fg",
        tone === "danger" && "border border-loss/40 bg-loss/15 text-red-300",
        tone === "amber" && "border border-amber-400/40 bg-amber-400/15 text-amber-200",
        className,
      )}
    >
      {children}
    </button>
  );
}

function PadButton({ children, onClick, disabled, className }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn("flex h-28 flex-col items-center justify-center gap-2 rounded-3xl font-display text-2xl uppercase tracking-wide transition active:scale-95 disabled:opacity-50", className)}
    >
      {children}
    </button>
  );
}

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
    <path d="M7 4.5v15l13-7.5z" />
  </svg>
);
const PauseIcon = () => (
  <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
    <rect x="6" y="4.5" width="4" height="15" rx="1" />
    <rect x="14" y="4.5" width="4" height="15" rx="1" />
  </svg>
);
const WhistleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="9" cy="14" r="5" />
    <path d="M12.5 10.5 21 7v4l-6 2M3 9 1.5 7.5M6 6 5 4" />
  </svg>
);

/** Keep the phone screen on while a match is running. */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    const get = () =>
      navigator.wakeLock
        .request("screen")
        .then((l) => (lock = l))
        .catch(() => {});
    get();
    const onVis = () => document.visibilityState === "visible" && get();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => {});
    };
  }, [on]);
}

function Penalties({ m, onSave, pending }: { m: ConsoleMatch; onSave: (h: number | null, a: number | null) => void; pending: boolean }) {
  const [h, setH] = useState(m.homePens?.toString() ?? "");
  const [a, setA] = useState(m.awayPens?.toString() ?? "");
  return (
    <details className="card group p-4" open={m.homePens != null}>
      <summary className="cursor-pointer list-none text-sm font-semibold">
        Penalty shoot-out <span className="font-normal text-muted">(knockouts, if level)</span>
      </summary>
      <div className="mt-3 flex items-center gap-2">
        <input className="input w-20 text-center" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, ""))} placeholder={m.home?.shortName} />
        <span className="text-muted">–</span>
        <input className="input w-20 text-center" inputMode="numeric" value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ""))} placeholder={m.away?.shortName} />
        <button className="btn-ghost ml-auto" disabled={pending} onClick={() => onSave(h === "" ? null : Number(h), a === "" ? null : Number(a))}>
          Save
        </button>
      </div>
    </details>
  );
}

function ReportBox({ initial, onSave, pending }: { initial: string; onSave: (t: string) => void; pending: boolean }) {
  const [t, setT] = useState(initial);
  return (
    <details className="card p-4" open={!!initial}>
      <summary className="cursor-pointer list-none text-sm font-semibold">
        Referee report <span className="font-normal text-muted">(private, admins only)</span>
      </summary>
      <textarea className="input mt-3" rows={3} value={t} onChange={(e) => setT(e.target.value)} placeholder="Incidents, lateness, injuries, misconduct…" />
      <button className="btn-ghost mt-2" disabled={pending} onClick={() => onSave(t)}>
        Save report
      </button>
    </details>
  );
}
