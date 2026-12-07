"use client";

import { useEffect, useState } from "react";

export function Countdown({ to }: { to: string }) {
  const target = Date.parse(to);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target - (now ?? target));
  const units = [
    ["Days", Math.floor(diff / 864e5)],
    ["Hrs", Math.floor((diff / 36e5) % 24)],
    ["Min", Math.floor((diff / 6e4) % 60)],
    ["Sec", Math.floor((diff / 1e3) % 60)],
  ] as const;
  return (
    <div className="flex items-center justify-center gap-2">
      {units.map(([l, v]) => (
        <div key={l} className="min-w-14 rounded-xl bg-surface-3 px-2 py-2 text-center">
          <div className="font-display text-2xl tabular-nums">{now === null ? "--" : String(v).padStart(2, "0")}</div>
          <div className="text-[9px] font-semibold uppercase tracking-widest text-subtle">{l}</div>
        </div>
      ))}
    </div>
  );
}
