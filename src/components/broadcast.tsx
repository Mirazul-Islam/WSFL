"use client";

import { useEffect, useRef, useState } from "react";

type Side = { name: string; color: string; score: number };

/**
 * Full-screen "GOAL!" burst when the score goes up while someone is watching.
 * The last seen score is kept per match in sessionStorage, so a reload doesn't replay it.
 */
export function GoalFlash({ matchId, home, away, live }: { matchId: number; home: Side; away: Side; live: boolean }) {
  const [flash, setFlash] = useState<{ side: Side; score: string; key: number } | null>(null);
  const sides = useRef({ home, away });
  sides.current = { home, away };
  const homeScore = home.score;
  const awayScore = away.score;
  useEffect(() => {
    const { home, away } = sides.current;
    const k = `sfl-score-${matchId}`;
    const prev = sessionStorage.getItem(k);
    sessionStorage.setItem(k, `${home.score}-${away.score}`);
    if (!live || !prev) return;
    const [h, a] = prev.split("-").map(Number);
    const scorer = home.score > h ? home : away.score > a ? away : null;
    if (!scorer) return;
    setFlash({ side: scorer, score: `${home.score}–${away.score}`, key: Date.now() });
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([120, 60, 120]);
    const t = setTimeout(() => setFlash(null), 3400);
    return () => clearTimeout(t);
  }, [matchId, homeScore, awayScore, live]);

  if (!flash) return null;
  return (
    <div
      key={flash.key}
      role="status"
      aria-live="assertive"
      onClick={() => setFlash(null)}
      className="goal-flash fixed inset-0 z-[90] grid cursor-pointer place-items-center overflow-hidden bg-ink/90 backdrop-blur-md"
    >
      <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 50%, ${flash.side.color}bb, ${flash.side.color}33 40%, transparent 70%)` }} aria-hidden />
      <div className="goal-rays absolute inset-[-50%]" aria-hidden />
      <div className="relative text-center">
        <p className="goal-word display foil-text text-[clamp(6rem,30vw,16rem)] leading-none">Goal!</p>
        <p className="goal-sub display mt-2 text-3xl sm:text-5xl">{flash.side.name}</p>
        <p className="goal-sub display mt-3 text-5xl tabular-nums text-gold sm:text-7xl">{flash.score}</p>
      </div>
    </div>
  );
}

/** Compact TV scorebug that slides in once the main scoreboard has scrolled away. */
export function ScoreBug({ watchId, children }: { watchId: string; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = document.getElementById(watchId);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [watchId]);
  return (
    <div
      ref={ref}
      aria-hidden={!show}
      className={`fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4 transition duration-300 ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      {children}
    </div>
  );
}
