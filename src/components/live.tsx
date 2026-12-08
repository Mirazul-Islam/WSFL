"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { matchMinute } from "@/lib/match-clock";

/** Re-fetches server data on an interval (used while matches are live). */
export function AutoRefresh({ seconds = 15, enabled = true }: { seconds?: number; enabled?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds, enabled]);
  return null;
}

/** Ticking match clock. Dates are passed as ISO strings from the server. */
export function LiveClock(props: { status: string; halfLength: number; firstHalfStartedAt: string | null; secondHalfStartedAt: string | null; pausedAt?: string | null; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return <span className={props.className}>{props.status === "halftime" ? "HT" : "LIVE"}</span>;
  const r = matchMinute({ ...props, now });
  return <span className={props.className}>{r?.label ?? ""}{props.pausedAt && props.status === "live" ? " · stopped" : ""}</span>;
}
