"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

/**
 * Home page intro: the floodlights at the BMO Centre switch on, the crest powers up, and the page is revealed.
 * Plays once per browser session and can be skipped with a click, tap or any key.
 *
 * The animation is pure CSS so it never blocks the page underneath. A tiny inline script (in <IntroBoot>) hides it
 * before the first paint when it has already played this session.
 */
export const INTRO_KEY = "sfl-intro";
const KEY = INTRO_KEY;
type W = Window & { __sflIntro?: number };
let phase: "unknown" | "playing" | "done" = "unknown";

export function Intro({ edition }: { edition: string }) {
  const [show, setShow] = useState(true);
  const finish = useCallback(() => {
    phase = "done";
    setShow(false);
  }, []);

  useLayoutEffect(() => {
    // The intro is on screen now (or isn't playing): the pre-paint cover from the root layout can go.
    document.documentElement.classList.remove("sfl-cover");
    if (phase === "done") return setShow(false);
    if (phase === "unknown") {
      const w = window as W;
      let play = false;
      try {
        play = !!w.__sflIntro || !sessionStorage.getItem(KEY);
        sessionStorage.setItem(KEY, "1");
      } catch {
        play = false;
      }
      w.__sflIntro = 0;
      if (!play || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        phase = "done";
        return setShow(false);
      }
      phase = "playing";
    }
  }, []);

  useEffect(() => {
    if (!show) return;
    const t = setTimeout(finish, 2900);
    const onKey = () => finish();
    document.addEventListener("keydown", onKey);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prev;
    };
  }, [show, finish]);

  if (!show) return null;
  const word = "WISE SFL";

  return (
    <div className="sfl-intro fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-[#050506]" onClick={finish} role="presentation" aria-hidden>
      {/* Floodlight banks */}
      {(["left-[8%]", "right-[8%]"] as const).map((pos, b) => (
        <div key={pos} className={`intro-bank absolute top-6 ${pos} grid grid-cols-4 gap-1.5`}>
          {Array.from({ length: 8 }, (_, i) => (
            <span
              key={i}
              className="block h-4 w-6 rounded-sm bg-[#fff8e1] shadow-[0_0_24px_6px_rgba(255,236,180,0.85)]"
              style={{ animationDelay: `${0.12 + b * 0.18 + (i % 4) * 0.04}s` }}
            />
          ))}
        </div>
      ))}
      <div className="intro-beam left-[14%]" style={{ ["--from" as string]: "-40deg", ["--to" as string]: "-24deg" }} />
      <div className="intro-beam left-[86%]" style={{ ["--from" as string]: "40deg", ["--to" as string]: "24deg" }} />
      <div className="intro-flash pointer-events-none absolute inset-0 bg-[#fff6dc]" />
      <div className="intro-floor absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_at_50%_100%,rgba(255,194,26,0.28),transparent_65%)]" />
      <div className="hex-bg intro-floor absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />

      <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
        <Image src="/brand/wise-sfl-crest.svg" alt="" width={200} height={200} priority className="intro-crest w-[clamp(120px,22vw,200px)]" />
        <p className="display mt-8 overflow-hidden text-[clamp(3rem,10vw,6.5rem)] leading-none">
          {word.split("").map((ch, i) => (
            <span
              key={i}
              className={`intro-letter ${i >= 5 ? "text-gold" : ""}`}
              style={{ animationDelay: `${1.05 + i * 0.045}s` }}
            >
              {ch === " " ? " " : ch}
            </span>
          ))}
        </p>
        <p className="intro-sub mt-4 text-xs font-semibold uppercase text-gold-2 sm:text-sm">{edition}</p>
      </div>

      <div className="absolute bottom-10 left-1/2 h-px w-48 -translate-x-1/2 bg-white/10">
        <div className="intro-bar h-full w-full bg-gradient-to-r from-gold-deep via-gold to-gold-2 shadow-[0_0_12px_rgba(255,194,26,0.9)]" />
      </div>
      <button type="button" onClick={finish} className="absolute bottom-6 right-6 rounded-full border border-white/15 px-3 py-1 text-[11px] uppercase tracking-widest text-white/60 hover:text-white">
        Skip
      </button>
    </div>
  );
}
