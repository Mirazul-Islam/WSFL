"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { addMatchEvent, matchControl, removeMatchEvent, savePenalties, saveReport, type Control } from "@/app/referee/actions";
import type { EventType } from "@/db/schema";
import { cn } from "@/lib/utils";
import { CardIcon } from "./icons";
import { matchMinute } from "@/lib/match-clock";

export type ConsolePlayer = { id: number; name: string; number: number | null; position: string | null; waiver: boolean; status: string; captain: boolean };
export type ConsoleTeam = { id: number; name: string; shortName: string; color: string; players: ConsolePlayer[] } | null;
export type ConsoleEvent = { id: number; type: EventType; teamId: number; playerName: string | null; playerTeamId: number | null; minute: number | null; note: string | null };
export type ConsoleMatch = {
  id: number;
  status: string;
  stage: string;
  halfLength: number;
  firstHalfStartedAt: string | null;
  secondHalfStartedAt: string | null;
  homeScore: number;
  awayScore: number;
  homePens: number | null;
  awayPens: number | null;
  report: string | null;
  home: ConsoleTeam;
  away: ConsoleTeam;
  events: ConsoleEvent[];
};

const EVENT_LABEL: Record<EventType, string> = { goal: "Goal", penalty_goal: "Penalty goal", own_goal: "Own goal", yellow: "Yellow card", red: "Red card" };

export function RefereeConsole({ m, isAdmin }: { m: ConsoleMatch; isAdmin: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [picker, setPicker] = useState<{ side: "home" | "away"; type: EventType } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    const r = setInterval(() => router.refresh(), 20000); // pick up changes from other devices
    return () => {
      clearInterval(id);
      clearInterval(r);
    };
  }, [router]);

  const clock = matchMinute({ status: m.status, halfLength: m.halfLength, firstHalfStartedAt: m.firstHalfStartedAt, secondHalfStartedAt: m.secondHalfStartedAt, now });
  const elapsed = (() => {
    const from = m.status === "live" ? (m.secondHalfStartedAt ?? m.firstHalfStartedAt) : null;
    if (!from) return null;
    const s = Math.max(0, Math.floor((now - Date.parse(from)) / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  })();

  const run = (fn: () => Promise<{ ok?: string; error?: string } | void>) =>
    start(async () => {
      const r = await fn();
      setMsg(r && (r.ok || r.error) ? r : null);
      router.refresh();
      if (r && r.ok) setTimeout(() => setMsg(null), 3000);
    });

  const control = (c: Control, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    run(() => matchControl(m.id, c));
  };

  const live = m.status === "live" || m.status === "halftime";
  const half = m.secondHalfStartedAt ? 2 : 1;
  const knockout = !["group", "crossover", "friendly"].includes(m.stage);

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-24">
      {/* Scoreboard */}
      <div className={cn("card overflow-hidden", live && "border-live/40")}>
        <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider">
          <span className={cn("flex items-center gap-2", live ? "text-live" : "text-muted")}>
            {live && <span className="live-dot" />}
            {m.status === "scheduled" ? "Not started" : m.status === "halftime" ? "Half-time" : m.status === "finished" ? "Full-time" : `${half === 1 ? "1st" : "2nd"} half`}
            {elapsed && <span className="font-normal normal-case tracking-normal text-muted">· {elapsed} into half</span>}
          </span>
          <span className="font-display text-xl tracking-wider text-fg">{clock?.label ?? ""}</span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-5">
          <TeamName t={m.home} />
          <div className="display px-2 text-6xl tabular-nums">
            {m.homeScore}<span className="mx-2 text-subtle">–</span>{m.awayScore}
          </div>
          <TeamName t={m.away} />
        </div>
        {m.homePens != null && <p className="-mt-3 pb-3 text-center text-sm text-muted">Pens {m.homePens}–{m.awayPens}</p>}
      </div>

      {/* Period controls */}
      <div className="grid gap-2">
        {m.status === "scheduled" && <BigButton onClick={() => control("start1")} disabled={pending}>▶ Kick off — 1st half</BigButton>}
        {m.status === "live" && half === 1 && <BigButton onClick={() => control("halftime")} disabled={pending} tone="ghost">⏸ Half-time</BigButton>}
        {m.status === "halftime" && <BigButton onClick={() => control("start2")} disabled={pending}>▶ Start 2nd half</BigButton>}
        {m.status === "live" && half === 2 && <BigButton onClick={() => control("fulltime", "End the match? The result goes into the table.")} disabled={pending} tone="ghost">⏹ Full-time</BigButton>}
        {m.status === "finished" && (
          <div className="grid grid-cols-2 gap-2">
            <BigButton onClick={() => control("reopen", "Reopen this match to make changes?")} disabled={pending} tone="ghost">↺ Reopen</BigButton>
            {isAdmin && <BigButton onClick={() => control("reset", "Reset the match to not-started and DELETE all events?")} disabled={pending} tone="danger">Reset match</BigButton>}
          </div>
        )}
      </div>

      {msg && <p className={cn("rounded-xl px-4 py-3 text-sm", msg.error ? "bg-loss/15 text-red-300" : "bg-win/15 text-green-300")}>{msg.error ?? msg.ok}</p>}

      {/* Event buttons */}
      {m.status !== "scheduled" && (
        <div className="grid grid-cols-2 gap-3">
          {(["home", "away"] as const).map((side) => {
            const t = side === "home" ? m.home : m.away;
            return (
              <div key={side} className="card p-3">
                <p className="mb-2 truncate text-center text-xs font-semibold uppercase tracking-wider" style={{ color: t?.color }}>{t?.name}</p>
                <div className="grid gap-2">
                  <button disabled={pending} onClick={() => setPicker({ side, type: "goal" })} className="btn-gold py-4 text-base">⚽ Goal</button>
                  <div className="grid grid-cols-2 gap-2">
                    <button disabled={pending} onClick={() => setPicker({ side, type: "yellow" })} className="btn-ghost py-3"><CardIcon color="yellow" /> Yellow</button>
                    <button disabled={pending} onClick={() => setPicker({ side, type: "red" })} className="btn-ghost py-3"><CardIcon color="red" /> Red</button>
                    <button disabled={pending} onClick={() => setPicker({ side, type: "penalty_goal" })} className="btn-ghost btn-sm">Pen goal</button>
                    <button disabled={pending} onClick={() => setPicker({ side, type: "own_goal" })} className="btn-ghost btn-sm">Own goal</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Timeline */}
      <div className="card">
        <p className="border-b border-line px-4 py-3 text-sm font-semibold">Match events</p>
        <ul className="divide-y divide-line">
          {[...m.events].reverse().map((e) => {
            const scoringTeam = e.teamId === m.home?.id ? m.home : m.away;
            return (
              <li key={e.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="w-9 font-display text-lg text-gold">{e.minute ?? "–"}&apos;</span>
                {e.type === "yellow" ? <CardIcon color="yellow" /> : e.type === "red" ? <CardIcon color="red" /> : <span>⚽</span>}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{e.playerName ?? "Unknown player"}</span>
                  <span className="text-xs text-muted">{EVENT_LABEL[e.type]}{e.type !== "yellow" && e.type !== "red" ? ` · ${scoringTeam?.shortName}` : ""}{e.note ? ` · ${e.note}` : ""}</span>
                </span>
                <button
                  disabled={pending}
                  className="btn-ghost btn-sm"
                  onClick={() => window.confirm("Undo this event?") && run(() => removeMatchEvent(e.id))}
                >
                  Undo
                </button>
              </li>
            );
          })}
          {m.events.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">No events yet.</li>}
        </ul>
      </div>

      {knockout && m.status !== "scheduled" && <Penalties m={m} onSave={(h, a) => run(() => savePenalties(m.id, h, a))} pending={pending} />}

      {/* Report */}
      <ReportBox initial={m.report ?? ""} pending={pending} onSave={(t) => run(() => saveReport(m.id, t))} />

      {picker && (
        <PlayerPicker
          team={picker.side === "home" ? m.home : m.away}
          type={picker.type}
          defaultMinute={clock?.minute ?? null}
          onClose={() => setPicker(null)}
          onPick={(playerId, minute) => {
            const p = picker;
            setPicker(null);
            run(() => addMatchEvent(m.id, { type: p.type, side: p.side, playerId, minute }));
          }}
        />
      )}
    </div>
  );
}

function TeamName({ t }: { t: ConsoleTeam }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 text-center">
      <span className="h-1.5 w-10 rounded-full" style={{ background: t?.color ?? "#333" }} />
      <span className="display text-3xl">{t?.shortName ?? "TBD"}</span>
      <span className="w-full truncate text-xs text-muted">{t?.name}</span>
    </div>
  );
}

function BigButton({ children, onClick, disabled, tone = "gold" }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; tone?: "gold" | "ghost" | "danger" }) {
  return (
    <button onClick={onClick} disabled={disabled} className={cn(tone === "gold" ? "btn-gold" : tone === "ghost" ? "btn-ghost" : "btn-danger", "w-full py-4 text-base")}>
      {children}
    </button>
  );
}

function PlayerPicker({
  team, type, defaultMinute, onClose, onPick,
}: {
  team: ConsoleTeam;
  type: EventType;
  defaultMinute: number | null;
  onClose: () => void;
  onPick: (playerId: number | null, minute: number | null) => void;
}) {
  const [minute, setMinute] = useState(defaultMinute?.toString() ?? "");
  const min = minute === "" ? null : Number(minute);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="card max-h-[85dvh] w-full max-w-md overflow-hidden rounded-b-none sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <p className="font-semibold">{EVENT_LABEL[type]} · {team?.name}</p>
            <p className="text-xs text-muted">{type === "own_goal" ? "Who put it in their own net?" : "Tap the player"}</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted">
            Min
            <input value={minute} onChange={(e) => setMinute(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="input w-16 px-2 py-1.5 text-center" />
          </label>
        </div>
        <ul className="max-h-[60dvh] divide-y divide-line overflow-y-auto">
          {team?.players.map((p) => (
            <li key={p.id}>
              <button onClick={() => onPick(p.id, min)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2 active:bg-surface-3">
                <span className="w-8 text-center font-display text-xl text-gold">{p.number ?? "–"}</span>
                <span className="flex-1 font-medium">{p.name}{p.captain && <span className="ml-1 text-xs text-gold">(C)</span>}</span>
                {p.position === "GK" && <span className="pill bg-surface-3 text-muted">GK</span>}
                {!p.waiver && <span className="pill bg-amber-500/15 text-amber-300" title="Waiver not signed">No waiver</span>}
                {p.status !== "active" && <span className="pill bg-loss/15 text-red-300">{p.status}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-2 border-t border-line p-3">
          <button className="btn-ghost" onClick={() => onPick(null, min)}>Unknown player</button>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function Penalties({ m, onSave, pending }: { m: ConsoleMatch; onSave: (h: number | null, a: number | null) => void; pending: boolean }) {
  const [h, setH] = useState(m.homePens?.toString() ?? "");
  const [a, setA] = useState(m.awayPens?.toString() ?? "");
  return (
    <div className="card p-4">
      <p className="mb-3 text-sm font-semibold">Penalty shoot-out (knockouts)</p>
      <div className="flex items-center gap-2">
        <input className="input w-20 text-center" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, ""))} placeholder={m.home?.shortName} />
        <span className="text-muted">–</span>
        <input className="input w-20 text-center" inputMode="numeric" value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ""))} placeholder={m.away?.shortName} />
        <button className="btn-ghost ml-auto" disabled={pending} onClick={() => onSave(h === "" ? null : Number(h), a === "" ? null : Number(a))}>Save</button>
      </div>
    </div>
  );
}

function ReportBox({ initial, onSave, pending }: { initial: string; onSave: (t: string) => void; pending: boolean }) {
  const [t, setT] = useState(initial);
  return (
    <div className="card p-4">
      <p className="mb-2 text-sm font-semibold">Referee report <span className="font-normal text-muted">(private — admins only)</span></p>
      <textarea className="input" rows={3} value={t} onChange={(e) => setT(e.target.value)} placeholder="Incidents, lateness, injuries, misconduct…" />
      <button className="btn-ghost mt-2" disabled={pending} onClick={() => onSave(t)}>Save report</button>
    </div>
  );
}
