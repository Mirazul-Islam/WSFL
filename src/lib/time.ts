import { LEAGUE } from "./league";

const TZ = LEAGUE.timeZone;

function parts(d: Date) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const o: Record<string, string> = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  return o;
}

/** Offset (ms) of league timezone vs UTC at a given instant. */
function tzOffset(d: Date) {
  const p = parts(d);
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - Math.floor(d.getTime() / 1000) * 1000;
}

/** Convert a league-local wall time ("2026-12-08", "21:00" — "24:00" allowed for midnight) to a UTC Date. */
export function localToUtc(date: string, time: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  let [hh, mm] = time.split(":").map(Number);
  let dayShift = 0;
  if (hh >= 24) { hh -= 24; dayShift = 1; }
  const guess = Date.UTC(y, m - 1, d + dayShift, hh, mm || 0);
  let utc = guess - tzOffset(new Date(guess));
  utc = guess - tzOffset(new Date(utc)); // second pass handles DST edges
  return new Date(utc);
}

/** Parse <input type="datetime-local"> value as league-local time. */
export function parseLocalInput(v: string | null | undefined): Date | null {
  if (!v) return null;
  const [date, time] = v.split("T");
  if (!date || !time) return null;
  return localToUtc(date, time.slice(0, 5));
}

/** Format a Date as a datetime-local input value in league time. */
export function toLocalInput(d: Date | null | undefined) {
  if (!d) return "";
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** YYYY-MM-DD in league time (for grouping fixtures by day). */
export function localDateKey(d: Date) {
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}`;
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, ...opts });

export const formatTime = (d: Date | null | undefined) => (d ? fmt({ hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(/\./g, "").toUpperCase() : "TBC");
export const formatDay = (d: Date) => fmt({ weekday: "long", month: "long", day: "numeric" }).format(d);
export const formatShortDay = (d: Date) => fmt({ weekday: "short", month: "short", day: "numeric" }).format(d);
export const formatDateTime = (d: Date | null | undefined) => (d ? `${formatShortDay(d)} · ${formatTime(d)}` : "Date TBC");
export const formatFull = (d: Date) => fmt({ dateStyle: "medium", timeStyle: "short" }).format(d);

/** Pretty label for a date key, e.g. "Tonight", "Tomorrow", "Tuesday, December 8". */
export function dayLabel(key: string, now = new Date()) {
  const today = localDateKey(now);
  const tomorrow = localDateKey(new Date(now.getTime() + 864e5));
  const yesterday = localDateKey(new Date(now.getTime() - 864e5));
  const noonUtc = localToUtc(key, "12:00");
  if (key === today) return "Today";
  if (key === tomorrow) return "Tomorrow";
  if (key === yesterday) return "Yesterday";
  return formatDay(noonUtc);
}

export function ageOn(dob: string, at = new Date()) {
  const [y, m, d] = dob.split("-").map(Number);
  const p = parts(at);
  let age = +p.year - y;
  if (+p.month < m || (+p.month === m && +p.day < d)) age--;
  return age;
}

type Kickoff = { kickoffAt: Date | null; timeTbc?: boolean | null };
/** Kick-off time for display, honouring "time to be confirmed". */
export const kickoffTime = (m: Kickoff) => (m.timeTbc ? "TBC" : formatTime(m.kickoffAt));
export const kickoffDateTime = (m: Kickoff) =>
  !m.kickoffAt ? "Date TBC" : m.timeTbc ? `${formatShortDay(m.kickoffAt)} · Time TBC` : formatDateTime(m.kickoffAt);

/** Matchday a kick-off belongs to: games up to 6 AM count toward the previous evening (they run late into the night). */
export const matchdayKey = (d: Date) => localDateKey(new Date(d.getTime() - 6 * 3600e3));
