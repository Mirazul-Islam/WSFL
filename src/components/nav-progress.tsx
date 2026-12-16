"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * A thin gold bar at the top of the screen that starts the instant a link is tapped and finishes when the
 * new page is on screen, so a slow server never looks like a dead click.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  // A route change finished: complete the bar, then hide it.
  useEffect(() => {
    clear();
    setState((s) => (s === "loading" ? "done" : s));
    timers.current.push(window.setTimeout(() => setState("idle"), 350));
  }, [pathname, search]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      // Same page (or just a #jump): nothing to wait for.
      if (url.pathname === location.pathname && url.search === location.search) return;
      clear();
      setState("loading");
      // Never leave a bar stuck if the navigation is abandoned.
      timers.current.push(window.setTimeout(() => setState("idle"), 15000));
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (state === "idle") return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[200] h-[3px]" aria-hidden>
      <div
        className={state === "loading" ? "nav-progress-run h-full bg-gold shadow-[0_0_12px_#ffc21a]" : "h-full w-full bg-gold opacity-0 transition-opacity duration-300"}
      />
    </div>
  );
}
