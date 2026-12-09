/**
 * Turns pasted referee availability into game assignments.
 *
 * One referee per line:   Name | email | Dec 22 9pm; Dec 22 10pm; Dec 23
 *  - email is optional (the referee is then matched to an existing account by name, or skipped)
 *  - a slot with a time ("9pm", "9 pm", "9pm-10pm", "21:00", "@11 pm") means the game that kicks off in that hour
 *  - a slot without a time means "any game that day"; those games are shared out between everyone free that day
 * Pure functions: no database access, so the admin preview and the save use exactly the same plan.
 */
import { LEAGUE } from "./league";

export type Slot = { date: string; hour: number | null; label: string };
export type RefLine = { line: number; name: string; email: string | null; slots: Slot[]; bad: string[] };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const EMAIL = /[^\s@,;<>()|]+@[^\s@,;<>()|]+\.[a-z]{2,}/i;

/** The year that puts month/day closest ahead of `now` (allowing ~6 weeks back for recent games). */
function yearFor(month: number, day: number, now: Date) {
  const y = now.getUTCFullYear();
  for (const cand of [y - 1, y, y + 1]) {
    const t = Date.UTC(cand, month, day);
    if (t >= now.getTime() - 45 * 864e5 && t <= now.getTime() + 320 * 864e5) return cand;
  }
  return y;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function parseSlot(raw: string, now = new Date(), inheritHour: number | null = null): Slot | null {
  const s = raw.toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, "$1").trim();
  if (!s) return null;
  let month = -1, day = -1, rest = "";
  // "29 Dec 9pm" (day first) is checked before "Dec 29 9pm", so the time isn't mistaken for the day.
  let m = s.match(/^(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(.*)$/);
  if (m) [month, day, rest] = [MONTHS.indexOf(m[2]), Number(m[1]), m[3]];
  else if ((m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{1,2})\b(.*)$/))) [month, day, rest] = [MONTHS.indexOf(m[1]), Number(m[2]), m[3]];
  if (month < 0 || day < 1 || day > 31) return null;

  let hour: number | null = inheritHour;
  const t = rest.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (t) {
    let h = Number(t[1]);
    const ap = t[3] ?? rest.slice((t.index ?? 0) + t[0].length).match(/\b(am|pm)\b/)?.[1]; // "9-10pm"
    if (ap === "pm" && h < 12) h += 12;
    else if (ap === "am" && h === 12) h = 0;
    else if (!ap && h < 12) h += 12; // evening league: "9" means 9 pm
    if (h >= 0 && h <= 23) hour = h;
  }
  const date = `${yearFor(month, day, now)}-${pad(month + 1)}-${pad(day)}`;
  const label = `${MONTHS[month][0].toUpperCase()}${MONTHS[month].slice(1)} ${day}${hour === null ? "" : ` ${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`}`;
  return { date, hour, label };
}

export function parseReferees(text: string, now = new Date()): RefLine[] {
  const out: RefLine[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const email = line.match(EMAIL)?.[0]?.toLowerCase() ?? null;
    const parts = line.split("|").map((p) => p.trim());
    let name: string, slotText: string;
    if (parts.length >= 2) {
      name = parts[0].replace(EMAIL, "").trim();
      slotText = parts.slice(1).join(";").replace(EMAIL, "");
    } else {
      // "Name email Dec 22 9pm; ..." without pipes: name is the text before the email or before the first date
      const firstDate = line.search(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d/i);
      const cut = email ? line.toLowerCase().indexOf(email) : firstDate;
      name = (cut > 0 ? line.slice(0, cut) : line).replace(/[,:;–—-]+$/, "").trim();
      slotText = cut >= 0 ? line.slice(cut).replace(EMAIL, "") : "";
    }
    if (!name) return;
    const slots: Slot[] = [];
    const bad: string[] = [];
    for (const piece of slotText.split(/[;\n]|,(?=\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)))/i)) {
      const p = piece.trim();
      if (!p) continue;
      const slot = parseSlot(p, now);
      if (slot) slots.push(slot);
      else bad.push(p);
    }
    out.push({ line: i + 1, name, email, slots: dedupe(slots), bad });
  });
  return out;
}

const dedupe = (s: Slot[]) => s.filter((x, i) => s.findIndex((y) => y.date === x.date && y.hour === x.hour) === i);

// ── Planning ──────────────────────────────────────────────────────────

export type PlanMatch = { id: number; kickoffAt: Date; homeTeamId: number | null; awayTeamId: number | null; refereeId: number | null; field?: string | null };
export type PlanRef = { key: string; name: string; userId: number | null; teamId: number | null; slots: Slot[] };
export type Plan = {
  assign: { matchId: number; refKey: string }[];
  notes: Record<string, string[]>;
  /** Games on the dates in the schedule that still have no referee. */
  open: number[];
};

const fmtParts = new Intl.DateTimeFormat("en-CA", { timeZone: LEAGUE.timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
function local(d: Date) {
  const p = Object.fromEntries(fmtParts.formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
}

/**
 * Timed slots are filled first (one game each); then each day's "any time" referees share that day's
 * remaining games, fewest-games-first. A referee is never given their own team's game or two games
 * at the same time. Games that already have a referee are left alone unless `replace` is set.
 */
export function planAssignments(refs: PlanRef[], matches: PlanMatch[], replace = false): Plan {
  const ms = [...matches].sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime() || (a.field ?? "").localeCompare(b.field ?? "") || a.id - b.id);
  const at = new Map(ms.map((m) => [m.id, local(m.kickoffAt)]));
  const taken = new Map<number, string>(); // matchId → refKey ("#<userId>" for existing assignments)
  if (!replace) for (const m of ms) if (m.refereeId) taken.set(m.id, `#${m.refereeId}`);
  const busy = new Map<string, Set<number>>();
  const isBusy = (r: PlanRef, m: PlanMatch) => busy.get(r.key)?.has(m.kickoffAt.getTime()) || (!replace && r.userId !== null && ms.some((o) => o.refereeId === r.userId && o.kickoffAt.getTime() === m.kickoffAt.getTime()));
  const own = (r: PlanRef, m: PlanMatch) => r.teamId !== null && (m.homeTeamId === r.teamId || m.awayTeamId === r.teamId);
  const notes: Record<string, string[]> = {};
  const note = (r: PlanRef, s: string) => (notes[r.key] ??= []).push(s);
  const assign: Plan["assign"] = [];
  const give = (r: PlanRef, m: PlanMatch) => {
    taken.set(m.id, r.key);
    assign.push({ matchId: m.id, refKey: r.key });
    (busy.get(r.key) ?? busy.set(r.key, new Set()).get(r.key)!).add(m.kickoffAt.getTime());
  };

  for (const r of refs)
    for (const s of r.slots.filter((x) => x.hour !== null)) {
      const inSlot = ms.filter((m) => at.get(m.id)!.date === s.date && at.get(m.id)!.hour === s.hour);
      const pick = inSlot.find((m) => !taken.has(m.id) && !own(r, m) && !isBusy(r, m));
      if (pick) give(r, pick);
      else if (!inSlot.length) note(r, `${s.label}: no game at that time`);
      else if (inSlot.every((m) => own(r, m))) note(r, `${s.label}: only their own team's game`);
      else note(r, `${s.label}: that game already has a referee`);
    }

  const days = [...new Set(refs.flatMap((r) => r.slots.filter((s) => s.hour === null).map((s) => s.date)))].sort();
  for (const day of days) {
    const dayRefs = refs.filter((r) => r.slots.some((s) => s.hour === null && s.date === day));
    const games = ms.filter((m) => at.get(m.id)!.date === day);
    if (!games.length) {
      for (const r of dayRefs) note(r, `${r.slots.find((s) => s.date === day && s.hour === null)!.label}: no games that day`);
      continue;
    }
    const count = new Map(dayRefs.map((r) => [r.key, 0]));
    for (const m of games) {
      if (taken.has(m.id)) continue;
      const cands = dayRefs.filter((r) => !own(r, m) && !isBusy(r, m)).sort((a, b) => count.get(a.key)! - count.get(b.key)!);
      if (cands[0]) {
        give(cands[0], m);
        count.set(cands[0].key, count.get(cands[0].key)! + 1);
      }
    }
    for (const r of dayRefs) if (!count.get(r.key)) note(r, `${r.slots.find((s) => s.date === day && s.hour === null)!.label}: no open game for them that day`);
  }

  const dates = new Set(refs.flatMap((r) => r.slots.map((s) => s.date)));
  const open = ms.filter((m) => dates.has(at.get(m.id)!.date) && !taken.has(m.id)).map((m) => m.id);
  return { assign, notes, open };
}
