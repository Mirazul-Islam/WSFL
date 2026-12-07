"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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

export function matchMinute(opts: {
  status: string;
  halfLength: number;
  firstHalfStartedAt: string | null;
  secondHalfStartedAt: string | null;
  now: number;
}) {
  const { status, halfLength, firstHalfStartedAt, secondHalfStartedAt, now } = opts;
  if (status === "halftime") return { label: "HT", minute: halfLength };
  if (status !== "live") return null;
  if (secondHalfStartedAt) {
    const m = Math.floor((now - Date.parse(secondHalfStartedAt)) / 60000) + 1 + halfLength;
    const cap = halfLength * 2;
    return { label: m > cap ? `${cap}+${m - cap}'` : `${m}'`, minute: Math.min(m, cap) };
  }
  if (firstHalfStartedAt) {
    const m = Math.floor((now - Date.parse(firstHalfStartedAt)) / 60000) + 1;
    return { label: m > halfLength ? `${halfLength}+${m - halfLength}'` : `${m}'`, minute: Math.min(m, halfLength) };
  }
  return { label: "LIVE", minute: 1 };
}

/** Ticking match clock. Dates are passed as ISO strings from the server. */
export function LiveClock(props: { status: string; halfLength: number; firstHalfStartedAt: string | null; secondHalfStartedAt: string | null; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return <span className={props.className}>{props.status === "halftime" ? "HT" : "LIVE"}</span>;
  const r = matchMinute({ ...props, now });
  return <span className={props.className}>{r?.label ?? ""}</span>;
}
