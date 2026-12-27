"use client";

import { safely } from "@/lib/net";
import { useMemo, useState, useTransition } from "react";
import { captainSaveLineup } from "@/app/captain/actions";
import { FORMATIONS, MAX_LINE, OUTFIELD, STARTERS, parseFormation, slotsFor } from "@/lib/formations";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

export type LineupPlayer = { id: number; first: string; last: string; number: number | null; position: string | null; eligible: "ok" | "unsigned" | "suspended" };
export type LineupMatch = { id: number; label: string; opponent: string; when: string; url: string };
export type SavedLineup = { formation: string; starters: (number | null)[]; bench: number[] };

/** Lines of the custom builder, defence → attack. The attacking-midfield line may stay empty. */
const LINES = [
  { label: "Defence", min: 1 },
  { label: "Midfield", min: 1 },
  { label: "Attacking mid", min: 0 },
  { label: "Attack", min: 1 },
] as const;
const isPreset = (f: string) => (FORMATIONS as readonly string[]).includes(f);
const toDraft = (f: string) => {
  const l = parseFormation(f) ?? [3, 3, 1];
  return l.length === 3 ? [l[0], l[1], 0, l[2]] : l;
};
const customOf = (f: string) => (isPreset(f) ? null : toDraft(f));

export function LineupBuilder({
  token,
  teamName,
  color,
  matches,
  saved,
  roster,
  initialMatchId,
}: {
  token: string;
  teamName: string;
  color: string;
  matches: LineupMatch[];
  saved: Record<number, SavedLineup>;
  roster: LineupPlayer[];
  initialMatchId: number;
}) {
  const [matchId, setMatchId] = useState(initialMatchId);
  const blank = (): SavedLineup => ({ formation: "3-3-1", starters: Array(STARTERS).fill(null), bench: [] });
  const [savedMap, setSavedMap] = useState(saved);
  const [lu, setLu] = useState<SavedLineup>(saved[initialMatchId] ?? blank());
  /** Numbers in the custom formation builder; null while a ready-made formation is chosen. */
  const [draft, setDraft] = useState<number[] | null>(() => customOf(lu.formation));
  const [active, setActive] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  const byId = useMemo(() => new Map(roster.map((p) => [p.id, p])), [roster]);
  const slots = slotsFor(lu.formation);
  const match = matches.find((m) => m.id === matchId)!;
  const inXI = (id: number) => lu.starters.indexOf(id);

  const change = (next: SavedLineup) => {
    setLu(next);
    setDirty(true);
    setMsg(null);
  };

  const pickMatch = (id: number) => {
    if (dirty && !window.confirm("You have unsaved changes. Switch match anyway?")) return;
    setMatchId(id);
    const next = savedMap[id] ?? blank();
    setLu(next);
    setDraft(customOf(next.formation));
    setActive(null);
    setDirty(false);
    setMsg(null);
  };

  const left = draft ? OUTFIELD - draft.reduce((a, b) => a + b, 0) : 0;
  const stepLine = (line: number, by: number) => {
    if (!draft) return;
    const next = draft.map((n, i) => (i === line ? n + by : n));
    setDraft(next);
    // The pitch follows as soon as all 7 outfield players have a line.
    const formation = next.filter((n) => n > 0).join("-");
    if (parseFormation(formation)) change({ ...lu, formation });
  };

  const tapPlayer = (p: LineupPlayer) => {
    const at = inXI(p.id);
    if (active == null) {
      if (at >= 0) return setActive(at);
      // Not in the XI and no position chosen: put them in the first empty place, else on the bench.
      const empty = lu.starters.indexOf(null);
      if (empty >= 0) return place(p.id, empty);
      return change({ ...lu, bench: lu.bench.includes(p.id) ? lu.bench.filter((b) => b !== p.id) : [...lu.bench, p.id] });
    }
    place(p.id, active);
  };

  const place = (id: number, slot: number) => {
    const starters = [...lu.starters];
    const from = starters.indexOf(id);
    const prev = starters[slot];
    starters[slot] = id;
    if (from >= 0 && from !== slot) starters[from] = prev; // swap places
    const bench = lu.bench.filter((b) => b !== id);
    if (prev != null && from < 0 && !bench.includes(prev)) bench.push(prev); // the replaced player goes to the bench
    change({ ...lu, starters, bench });
    const nextEmpty = starters.findIndex((s, i) => s == null && i > slot);
    setActive(nextEmpty >= 0 ? nextEmpty : null);
  };

  const autoPick = () => {
    // Signed players first; unsigned ones fill the gaps (they are flagged below). Suspended players never.
    const pool = [...roster.filter((p) => p.eligible === "ok"), ...roster.filter((p) => p.eligible === "unsigned")];
    const starters = [...lu.starters];
    const used = new Set(starters.filter((x): x is number => x != null));
    slots.forEach((s, i) => {
      if (starters[i] != null) return;
      const pick = pool.find((p) => !used.has(p.id) && p.position === s.role) ?? (s.role === "GK" ? undefined : pool.find((p) => !used.has(p.id) && p.position !== "GK")) ?? pool.find((p) => !used.has(p.id));
      if (pick) {
        starters[i] = pick.id;
        used.add(pick.id);
      }
    });
    const bench = pool.filter((p) => !used.has(p.id)).map((p) => p.id);
    change({ ...lu, starters, bench });
    setActive(null);
  };

  const save = () =>
    start(async () => {
      const r = await safely(() => captainSaveLineup(token, { matchId, ...lu }));
      setMsg(r);
      if (r?.ok) {
        setSavedMap((m) => ({ ...m, [matchId]: lu }));
        setDirty(false);
      }
    });

  const name = (id: number | null) => {
    const p = id != null ? byId.get(id) : null;
    return p ? `${p.number != null ? `${p.number} ` : ""}${p.first} ${p.last}` : "";
  };
  const shareText = useMemo(() => {
    const line = (role: string) =>
      slots
        .map((s, i) => (s.role === role ? lu.starters[i] : null))
        .filter((x): x is number => x != null)
        .map(name)
        .join(", ");
    return [
      `${teamName} lineup vs ${match.opponent} (${match.when})`,
      `Formation ${lu.formation}`,
      `GK: ${line("GK") || "–"}`,
      `DEF: ${line("DEF") || "–"}`,
      `MID: ${line("MID") || "–"}`,
      `FWD: ${line("FWD") || "–"}`,
      lu.bench.length ? `Subs: ${lu.bench.map(name).join(", ")}` : "",
      "",
      `Follow it live: ${match.url}`,
    ]
      .filter((l, i, a) => l !== "" || i === a.length - 2)
      .join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lu, match, teamName]);

  const problems = lu.starters.map((id) => (id != null ? byId.get(id) : null)).filter((p) => p && p.eligible !== "ok") as LineupPlayer[];
  const filled = lu.starters.filter((x) => x != null).length;

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-4">
        <label className="block">
          <span className="label">Match</span>
          <select className="input" value={matchId} onChange={(e) => pickMatch(Number(e.target.value))}>
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
                {savedMap[m.id] ? " · lineup set" : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FORMATIONS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setDraft(null);
                change({ ...lu, formation: f });
              }}
              className={cn("rounded-lg px-3 py-1.5 font-display text-lg", !draft && lu.formation === f ? "bg-gold text-ink" : "bg-surface-2 text-muted hover:text-fg")}
            >
              {f}
            </button>
          ))}
          <button
            type="button"
            aria-expanded={!!draft}
            onClick={() => setDraft(draft ?? toDraft(lu.formation))}
            className={cn("rounded-lg px-3 py-1.5 font-display text-lg", draft ? "bg-gold text-ink" : "bg-surface-2 text-muted hover:text-fg")}
          >
            Custom
          </button>
        </div>
        {draft && (
          <div className="rounded-xl border border-line bg-surface-2 p-3">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {LINES.map((l, i) => (
                <div key={l.label} className="flex flex-col items-center gap-1.5 rounded-lg bg-surface px-2 py-2.5" role="group" aria-label={l.label}>
                  <span className="text-xs font-medium text-muted">{l.label}</span>
                  <div className="flex items-center gap-2">
                    <button type="button" className="btn-ghost size-10 !p-0 text-lg" disabled={draft[i] <= l.min} onClick={() => stepLine(i, -1)} aria-label={`Fewer in ${l.label.toLowerCase()}`}>
                      −
                    </button>
                    <span className="w-6 text-center font-display text-2xl">{draft[i]}</span>
                    <button type="button" className="btn-ghost size-10 !p-0 text-lg" disabled={left <= 0 || draft[i] >= MAX_LINE} onClick={() => stepLine(i, 1)} aria-label={`More in ${l.label.toLowerCase()}`}>
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className={cn("mt-2.5 text-center text-xs", left ? "text-gold" : "text-muted")} aria-live="polite">
              {left
                ? `${left} more player${left === 1 ? "" : "s"} to place. Tap + on a line.`
                : `${lu.formation} plus the goalkeeper: all ${STARTERS} placed. To change it, take a player off one line, then add to another.`}
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        {/* Pitch */}
        <div>
          <div className="relative mx-auto aspect-[3/4] max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[repeating-linear-gradient(180deg,#0f3d25_0,#0f3d25_10%,#11472b_10%,#11472b_20%)]">
            <div className="pointer-events-none absolute inset-3 rounded-2xl border-2 border-white/20" />
            <div className="pointer-events-none absolute inset-x-3 top-1/2 border-t-2 border-white/20" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/20" />
            <div className="pointer-events-none absolute bottom-3 left-1/2 h-[14%] w-[44%] -translate-x-1/2 border-2 border-b-0 border-white/20" />
            <div className="pointer-events-none absolute left-1/2 top-3 h-[14%] w-[44%] -translate-x-1/2 border-2 border-t-0 border-white/20" />
            {slots.map((s, i) => {
              const p = lu.starters[i] != null ? byId.get(lu.starters[i]!) : null;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    if (active == null || active === i) return setActive(active === i ? null : i);
                    // Second tap on another place: swap the two.
                    const starters = [...lu.starters];
                    [starters[active], starters[i]] = [starters[i], starters[active]];
                    change({ ...lu, starters });
                    setActive(null);
                  }}
                  className="absolute flex w-[19%] max-w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition-[left,top] duration-300"
                  style={{ left: `${s.x}%`, top: `${s.y}%` }}
                  aria-label={p ? `${s.role}: ${p.first} ${p.last}` : `Empty ${s.role} place`}
                >
                  <span
                    className={cn(
                      "grid size-11 place-items-center rounded-full border-2 font-display text-xl shadow-lg transition",
                      active === i ? "scale-110 border-gold ring-4 ring-gold/40" : p ? "border-white/80" : "border-dashed border-white/50 bg-black/30 text-white/70",
                      p && p.eligible !== "ok" && "border-red-400",
                    )}
                    style={p ? { background: color, color: contrast(color) } : undefined}
                  >
                    {p ? (p.number ?? "•") : s.role === "GK" ? "GK" : "+"}
                  </span>
                  <span className={cn("max-w-full truncate rounded px-1.5 py-0.5 text-[10px] font-bold", p ? "bg-black/60 text-white" : "text-white/60")}>
                    {p ? p.last || p.first : s.role}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-center text-xs text-muted">
            {active != null ? (
              <span className="text-gold">Now tap a player for the {slots[active].role} place ↓</span>
            ) : (
              "Tap a place on the pitch, then a player. Tap two placed players to swap them."
            )}
          </p>
        </div>

        {/* Players */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold">
              Starting {filled}/{STARTERS} · Subs {lu.bench.length}
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost btn-sm" onClick={autoPick}>
                Auto-fill
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => {
                  setDraft(null);
                  change(blank());
                }}>
                Clear
              </button>
            </div>
          </div>
          <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto">
            {roster.map((p) => {
              const at = inXI(p.id);
              const onBench = lu.bench.includes(p.id);
              return (
                <li key={p.id} className={cn("flex items-center gap-3 px-4 py-2.5", active != null && "cursor-pointer hover:bg-surface-2")} onClick={() => tapPlayer(p)}>
                  <span className="w-7 text-center font-display text-xl text-muted">{p.number ?? "–"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {p.first} {p.last}
                    </span>
                    <span className="text-[11px] text-muted">
                      {p.position ?? "Any position"}
                      {p.eligible === "unsigned" && <span className="text-amber-300"> · waiver not signed</span>}
                      {p.eligible === "suspended" && <span className="text-red-300"> · suspended</span>}
                    </span>
                  </span>
                  {at >= 0 ? (
                    <span className="pill bg-gold/15 text-gold">{slots[at].role}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        change({ ...lu, bench: onBench ? lu.bench.filter((b) => b !== p.id) : [...lu.bench, p.id] });
                      }}
                      className={cn("pill", onBench ? "bg-sky-500/15 text-sky-300" : "bg-surface-3 text-muted")}
                    >
                      {onBench ? "Sub ✓" : "+ Sub"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {problems.length > 0 && (
        <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          {problems.map((p) => `${p.first} ${p.last}`).join(", ")} can&apos;t play yet ({problems.some((p) => p.eligible === "suspended") ? "suspended or " : ""}waiver not signed).
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-gold" disabled={pending || !dirty || left > 0} onClick={save}>
          {pending ? "Saving…" : dirty ? "Save lineup" : "Saved ✓"}
        </button>
        <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}>
          Share on WhatsApp
        </a>
        <CopyButton text={shareText} label="Copy lineup" className="btn-ghost" />
        {msg && <span className={cn("text-sm", msg.error ? "text-red-300" : "text-green-400")}>{msg.error ?? msg.ok}</span>}
      </div>
      <p className="text-xs text-subtle">Saved lineups show on the public match page, so your players and fans can see them.</p>
    </div>
  );
}

function contrast(hex: string) {
  const h = hex.replace("#", "");
  if (h.length < 6) return "#fff";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#0B0B0E" : "#FFFFFF";
}
