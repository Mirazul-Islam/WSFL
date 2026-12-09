"use client";

import { useMemo, useState } from "react";
import { LAWS, lawText, type Law, type LawBlock } from "@/lib/laws";
import { cn } from "@/lib/utils";

/**
 * The 17 laws with a search box and an index.
 * "public": every law open, for reading. "referee": collapsed to the one-line summary so a
 * referee can scan quickly on the pitch; searching opens the matches.
 */
export function LawsBook({ variant = "public" }: { variant?: "public" | "referee" }) {
  const [q, setQ] = useState("");
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = useMemo(() => (words.length ? LAWS.filter((l) => { const t = lawText(l).toLowerCase(); return words.every((w) => t.includes(w)); }) : LAWS), [words.join(" ")]); // eslint-disable-line react-hooks/exhaustive-deps
  const searching = words.length > 0;

  return (
    <div className="space-y-5">
      <div className={cn("sticky z-20 -mx-1 bg-ink/90 px-1 py-2 backdrop-blur", variant === "referee" ? "top-14 lg:top-0" : "top-16")}>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" aria-hidden>⌕</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the laws: corner, 5 m, keeper, red card…"
            className="input w-full bg-ink/95 pl-9 backdrop-blur"
            aria-label="Search the laws"
          />
        </div>
        {searching && <p className="mt-2 px-1 text-xs text-muted">{shown.length ? `${shown.length} law${shown.length === 1 ? "" : "s"} mention “${q.trim()}”` : `Nothing found for “${q.trim()}”.`}</p>}
      </div>

      {!searching && (
        <nav aria-label="Laws index" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {LAWS.map((l) => (
            <a key={l.n} href={`#law-${l.n}`} className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm transition hover:border-gold/50 hover:bg-surface-2">
              <span className="display w-7 shrink-0 text-xl text-gold">{l.n}</span>
              <span className="min-w-0 truncate">{l.title}</span>
            </a>
          ))}
        </nav>
      )}

      <div className="space-y-3">
        {shown.map((l) => (
          <LawCard key={l.n} law={l} open={variant === "public" || searching} words={words} />
        ))}
      </div>
    </div>
  );
}

function LawCard({ law, open, words }: { law: Law; open: boolean; words: string[] }) {
  return (
    <details id={`law-${law.n}`} open={open} className="card group scroll-mt-32 overflow-hidden [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-start gap-4 p-4 sm:p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gold/10 ring-1 ring-gold/30">
          <span className="text-[9px] font-semibold uppercase tracking-[.2em] text-gold/80">Law</span>
          <span className="display -mt-1 text-2xl text-gold">{law.n}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="display block text-2xl sm:text-3xl">{law.title}</span>
          <span className="mt-1 block text-sm leading-relaxed text-muted">
            <Hl text={law.short} words={words} />
          </span>
        </span>
        <span className="mt-1 shrink-0 text-subtle transition group-open:rotate-180" aria-hidden>▾</span>
      </summary>
      <div className="space-y-4 border-t border-line px-4 pb-5 pt-4 sm:px-5 sm:pl-[5.25rem]">
        {law.blocks.map((b, i) => (
          <Block key={i} b={b} words={words} />
        ))}
      </div>
    </details>
  );
}

function Block({ b, words }: { b: LawBlock; words: string[] }) {
  if (b.kind === "text") return <p className="text-[15px] leading-relaxed text-fg/90"><Hl text={b.text} words={words} /></p>;
  if (b.kind === "league")
    return (
      <div className="flex gap-3 rounded-xl border border-gold/40 bg-gold/10 p-3.5 text-sm leading-relaxed">
        <span className="h-fit shrink-0 self-start rounded-md bg-gold px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">Wise SFL rule</span>
        <p className="text-gold-2"><Hl text={b.text} words={words} /></p>
      </div>
    );
  if (b.kind === "sanction")
    return (
      <div className="rounded-xl border border-line-2 bg-surface-2 p-3.5">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.18em] text-subtle">If it's broken</p>
        <Items items={b.items} words={words} />
      </div>
    );
  if (b.kind === "card")
    return (
      <div className={cn("rounded-xl border p-3.5", b.tone === "yellow" ? "border-amber-400/40 bg-amber-400/[.07]" : "border-live/40 bg-live/[.07]")}>
        <p className="mb-2 flex items-center gap-2 font-semibold">
          <span className={cn("inline-block h-5 w-3.5 rounded-[3px] shadow", b.tone === "yellow" ? "bg-amber-300" : "bg-live")} aria-hidden />
          {b.title}
        </p>
        <Items items={b.items} words={words} />
      </div>
    );
  return (
    <div>
      {b.title && <p className="mb-2 text-sm font-semibold text-fg">{b.title}</p>}
      <Items items={b.items} words={words} ordered={b.ordered} />
    </div>
  );
}

function Items({ items, words, ordered }: { items: string[]; words: string[]; ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={cn("space-y-1.5 text-[15px] leading-relaxed text-fg/90", ordered ? "list-decimal pl-5 marker:text-subtle" : "")}>
      {items.map((t, i) => (
        <li key={i} className={ordered ? "pl-1" : "relative pl-4 before:absolute before:left-0 before:top-[.7em] before:size-1.5 before:rounded-full before:bg-gold/70"}>
          <Hl text={t} words={words} />
        </li>
      ))}
    </Tag>
  );
}

/** Highlights search words. */
function Hl({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-gold/30 px-0.5 text-fg">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** Field of play, to scale: 60 × 30 m, 18 × 10 m penalty areas, 9 m spots, 1 m corner arcs, 3 m kick-off circle. */
export function FieldDiagram({ className }: { className?: string }) {
  const W = 60, H = 30, pad = 4.4;
  const pa = { w: 10, h: 18 };
  const y0 = (H - pa.h) / 2;
  const line = { stroke: "currentColor", strokeWidth: 0.18, fill: "none" } as const;
  const label = { fill: "var(--color-gold)", fontSize: 2, fontWeight: 700, textAnchor: "middle" } as const;
  return (
    <figure className={cn("rounded-2xl border border-line bg-[#0d1a12] p-3 sm:p-4", className)}>
      <svg viewBox={`${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}`} className="w-full text-white/75" role="img" aria-label="Field of play: 60 by 30 metres, penalty areas 18 metres wide and 10 metres deep, penalty spot 9 metres from goal.">
        <defs>
          <pattern id="mow" width="7.5" height={H} patternUnits="userSpaceOnUse">
            <rect width="3.75" height={H} fill="#13261a" />
            <rect x="3.75" width="3.75" height={H} fill="#102016" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#mow)" />
        <rect width={W} height={H} {...line} strokeWidth={0.25} />
        <line x1={W / 2} y1={0} x2={W / 2} y2={H} {...line} />
        <circle cx={W / 2} cy={H / 2} r={3} {...line} />
        <circle cx={W / 2} cy={H / 2} r={0.3} fill="currentColor" />
        {[0, 1].map((side) => {
          const x = side ? W - pa.w : 0;
          const spot = side ? W - 9 : 9;
          const gx = side ? W : -1.2;
          return (
            <g key={side}>
              <rect x={x} y={y0} width={pa.w} height={pa.h} {...line} />
              <circle cx={spot} cy={H / 2} r={0.3} fill="currentColor" />
              <rect x={gx} y={H / 2 - 2.5} width={1.2} height={5} fill="none" stroke="var(--color-gold)" strokeWidth={0.2} />
            </g>
          );
        })}
        {[[0, 0, "M1 0 A1 1 0 0 1 0 1"], [W, 0, "M-1 0 A1 1 0 0 0 0 1"], [0, H, "M0 -1 A1 1 0 0 1 1 0"], [W, H, "M0 -1 A1 1 0 0 0 -1 0"]].map(([x, y, d], i) => (
          <path key={i} d={d as string} transform={`translate(${x} ${y})`} {...line} />
        ))}
        {/* dimensions */}
        <g fill="none" stroke="var(--color-gold)" strokeWidth={0.12} opacity={0.9}>
          <line x1={0} y1={-1.6} x2={W} y2={-1.6} />
          <line x1={W + 1.6} y1={0} x2={W + 1.6} y2={H} />
          <line x1={0} y1={y0 - 0.9} x2={pa.w} y2={y0 - 0.9} />
          <line x1={pa.w + 0.9} y1={y0} x2={pa.w + 0.9} y2={y0 + pa.h} />
        </g>
        <text x={W / 2} y={-2.3} {...label}>60 m</text>
        <text x={W + 2.3} y={H / 2} {...label} transform={`rotate(90 ${W + 2.3} ${H / 2})`}>30 m</text>
        <text x={pa.w / 2} y={y0 - 1.4} {...label}>10 m</text>
        <text x={pa.w + 2.2} y={H / 2} {...label} transform={`rotate(90 ${pa.w + 2.2} ${H / 2})`}>18 m</text>
        <text x={5.6} y={H / 2 + 2.8} {...label} fontSize={1.7}>9 m spot</text>
        <text x={W / 2} y={H / 2 + 5.2} {...label} fontSize={1.7}>3 m at kick-off</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">Recommended size. Corner arcs have a 1 m radius.</figcaption>
    </figure>
  );
}
