/** Current match minute from the half start times (shared by server and client). */
export function matchMinute(opts: {
  status: string;
  halfLength: number;
  firstHalfStartedAt: string | null;
  secondHalfStartedAt: string | null;
  /** While the referee has stopped the clock, time stands still at this instant. */
  pausedAt?: string | null;
  now: number;
}) {
  const { status, halfLength, firstHalfStartedAt, secondHalfStartedAt } = opts;
  const now = opts.pausedAt ? Date.parse(opts.pausedAt) : opts.now;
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
