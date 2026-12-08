"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { RuleSection } from "@/lib/handbook";
import { cn } from "@/lib/utils";

export type DeckCard = { big: string; title: string; text: string; tone?: "gold" | "red" | "green" | "blue" };

const TONE = {
  gold: "from-gold/25 text-gold",
  red: "from-live/25 text-live",
  green: "from-win/25 text-win",
  blue: "from-sky-400/25 text-sky-300",
};

/** "The game in 60 seconds": swipeable cards (scroll-snap), arrows and dots on larger screens. */
export function RulesDeck({ cards }: { cards: DeckCard[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-i]").forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);

  const go = (i: number) => {
    const el = track.current?.querySelector<HTMLElement>(`[data-i="${Math.max(0, Math.min(cards.length - 1, i))}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  };

  return (
    <div>
      <div
        ref={track}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:-mx-6 sm:gap-4 sm:px-6"
        aria-roledescription="carousel"
      >
        {cards.map((c, i) => (
          <article
            key={c.title}
            data-i={i}
            aria-label={`${i + 1} of ${cards.length}: ${c.title}`}
            className="relative flex aspect-[4/5] w-[78%] lg:aspect-[1/1.08] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-white/10 bg-surface p-6 sm:w-[44%] lg:w-[30%] xl:w-[23%]"
          >
            <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-b to-transparent opacity-80", TONE[c.tone ?? "gold"].split(" ")[0])} />
            <span className="relative text-[11px] font-semibold uppercase tracking-[.2em] text-subtle">
              {String(i + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}
            </span>
            <p className={cn("display relative mt-auto text-[clamp(3.5rem,14vw,5.5rem)] leading-[0.85]", TONE[c.tone ?? "gold"].split(" ")[1])}>{c.big}</p>
            <h3 className="display relative mt-4 text-2xl">{c.title}</h3>
            <p className="relative mt-2 text-sm leading-relaxed text-muted">{c.text}</p>
          </article>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {cards.map((c, i) => (
            <button
              key={c.title}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to card ${i + 1}`}
              className={cn("h-1.5 rounded-full transition-all", i === active ? "w-6 bg-gold" : "w-1.5 bg-white/25 hover:bg-white/50")}
            />
          ))}
        </div>
        <div className="hidden gap-2 sm:flex">
          <button type="button" onClick={() => go(active - 1)} disabled={active === 0} className="btn-ghost btn-sm disabled:opacity-40" aria-label="Previous">
            ←
          </button>
          <button type="button" onClick={() => go(active + 1)} disabled={active === cards.length - 1} className="btn-ghost btn-sm disabled:opacity-40" aria-label="Next">
            →
          </button>
        </div>
      </div>
    </div>
  );
}

function Mark({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-gold/30 px-0.5 text-fg">{text.slice(i, i + q.length)}</mark>
      <Mark text={text.slice(i + q.length)} q={q} />
    </>
  );
}

/** The full handbook with instant search. */
export function Handbook({ sections }: { sections: RuleSection[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      sections
        .map((s, i) => ({ ...s, n: i + 1, rules: s.rules.filter((r) => !q || r.title.toLowerCase().includes(q) || r.text.toLowerCase().includes(q)) }))
        .filter((s) => s.rules.length),
    [sections, q],
  );
  const total = filtered.reduce((n, s) => n + s.rules.length, 0);

  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      <aside className="hidden lg:block">
        <nav className="sticky top-24 grid gap-1 text-sm">
          {sections.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-lg px-3 py-2 text-muted hover:bg-surface-2 hover:text-fg">
              <span className="mr-2 font-display text-gold">{String(i + 1).padStart(2, "0")}</span>
              {s.title}
            </a>
          ))}
        </nav>
      </aside>
      <div>
        <div className="sticky top-16 z-20 -mx-4 bg-ink/90 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:px-0">
          <label className="relative block">
            <span className="sr-only">Search the rules</span>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the rules: sliding, late, red card, refund…"
              className="input h-12 pl-10 text-base"
            />
          </label>
          {q && <p className="mt-2 text-xs text-muted">{total ? `${total} rule${total === 1 ? "" : "s"} match “${query.trim()}”` : `Nothing matches “${query.trim()}”.`}</p>}
        </div>

        <div className="mt-6 space-y-12">
          {filtered.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-36">
              <h3 className="display mb-4 flex items-baseline gap-3 text-3xl sm:text-4xl">
                <span className="text-gold">{String(s.n).padStart(2, "0")}</span> {s.title}
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {s.rules.map((r) => (
                  <div key={r.title} className="card p-5">
                    <h4 className="font-semibold text-gold-2">
                      <Mark text={r.title} q={q} />
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      <Mark text={r.text} q={q} />
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
