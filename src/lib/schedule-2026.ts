import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { groups, matches, seasons, teams, type MatchStage } from "@/db/schema";
import { localToUtc } from "./time";
import { token } from "./utils";

/** Official 13th Annual Tournament — Winter 2026 (8 Dec 2026 – 3 Feb 2027). */
export const WINTER_2026 = {
  name: "13th Annual Tournament",
  label: "Winter 2026",
  startsOn: "2026-12-08",
  paymentDeadline: "2026-12-02",
  qualifiersPerGroup: 2,
  crossoverWinPoints: 1,
  crossoverDrawPoints: 0,
};

type T = { name: string; short: string; group: "A" | "B"; c1: string; c2: string };
export const WINTER_2026_TEAMS: T[] = [
  { name: "Bora Bora", short: "BOR", group: "A", c1: "#0EA5E9", c2: "#0B0B0E" },
  { name: "Halifax Eagles", short: "EAG", group: "A", c1: "#1D4ED8", c2: "#FFFFFF" },
  { name: "Shaheen FC", short: "SHA", group: "A", c1: "#16A34A", c2: "#FFFFFF" },
  { name: "Halifax Falcons", short: "FAL", group: "A", c1: "#DC2626", c2: "#FFFFFF" },
  { name: "CICrack FC", short: "CIC", group: "A", c1: "#F97316", c2: "#0B0B0E" },
  { name: "Inter de Halifax", short: "IDH", group: "B", c1: "#1E3A8A", c2: "#FACC15" },
  { name: "223 VIII Shadow Leopards", short: "223", group: "B", c1: "#27272A", c2: "#EAB308" },
  { name: "Banu Umayyah", short: "BNU", group: "B", c1: "#FFFFFF", c2: "#166534" },
  { name: "Iconic", short: "ICO", group: "B", c1: "#7C3AED", c2: "#FFFFFF" },
  { name: "Moshe FC", short: "MOS", group: "B", c1: "#E11D48", c2: "#FFFFFF" },
];

type F = { no: number; date: string; time: string | null; field: string | null; stage: MatchStage; home: string; away: string };
// time: league-local kick-off ("00:00" = 12 AM on that date); null = TBC
export const WINTER_2026_FIXTURES: F[] = [
  { no: 1, date: "2026-12-08", time: "23:00", field: "Field 2", stage: "crossover", home: "Bora Bora", away: "223 VIII Shadow Leopards" },
  { no: 2, date: "2026-12-10", time: "23:00", field: "Field 2", stage: "crossover", home: "CICrack FC", away: "Moshe FC" },
  { no: 3, date: "2026-12-12", time: "00:00", field: "Field 3", stage: "crossover", home: "Shaheen FC", away: "Banu Umayyah" },
  { no: 4, date: "2026-12-14", time: "23:00", field: "Field 2", stage: "crossover", home: "Halifax Eagles", away: "Inter de Halifax" },
  { no: 5, date: "2026-12-14", time: "23:00", field: "Field 3", stage: "group", home: "223 VIII Shadow Leopards", away: "Moshe FC" },
  { no: 6, date: "2026-12-15", time: "23:00", field: "Field 2", stage: "group", home: "Bora Bora", away: "Halifax Eagles" },
  { no: 7, date: "2026-12-15", time: "23:00", field: "Field 3", stage: "group", home: "Banu Umayyah", away: "Iconic" },
  { no: 8, date: "2026-12-17", time: "23:00", field: "Field 2", stage: "group", home: "Shaheen FC", away: "Halifax Falcons" },
  { no: 9, date: "2026-12-17", time: "23:00", field: "Field 3", stage: "group", home: "Inter de Halifax", away: "223 VIII Shadow Leopards" },
  { no: 10, date: "2026-12-22", time: "21:00", field: "Field 1", stage: "group", home: "Halifax Eagles", away: "Halifax Falcons" },
  { no: 11, date: "2026-12-22", time: "22:00", field: "Field 1", stage: "group", home: "Inter de Halifax", away: "Iconic" },
  { no: 12, date: "2026-12-23", time: "22:00", field: "Field 3", stage: "group", home: "Bora Bora", away: "CICrack FC" },
  { no: 13, date: "2026-12-26", time: "20:00", field: "Field 1", stage: "group", home: "Banu Umayyah", away: "223 VIII Shadow Leopards" },
  { no: 14, date: "2026-12-26", time: "21:00", field: "Field 1", stage: "crossover", home: "Halifax Falcons", away: "Iconic" },
  { no: 15, date: "2026-12-27", time: "22:00", field: "Field 3", stage: "group", home: "Halifax Eagles", away: "Shaheen FC" },
  { no: 16, date: "2026-12-27", time: "23:00", field: "Field 3", stage: "group", home: "Inter de Halifax", away: "Moshe FC" },
  { no: 17, date: "2026-12-28", time: "21:00", field: "Field 3", stage: "group", home: "Halifax Falcons", away: "CICrack FC" },
  { no: 18, date: "2026-12-29", time: "22:00", field: "Field 3", stage: "group", home: "Iconic", away: "223 VIII Shadow Leopards" },
  { no: 19, date: "2026-12-29", time: "23:00", field: "Field 3", stage: "group", home: "Bora Bora", away: "Shaheen FC" },
  { no: 20, date: "2026-12-30", time: "22:00", field: "Field 1", stage: "group", home: "Banu Umayyah", away: "Moshe FC" },
  { no: 21, date: "2027-01-04", time: "23:00", field: "Field 2", stage: "group", home: "Halifax Eagles", away: "CICrack FC" },
  { no: 22, date: "2027-01-07", time: "23:00", field: "Field 1", stage: "group", home: "Bora Bora", away: "Halifax Falcons" },
  { no: 23, date: "2026-12-17", time: "23:00", field: "Field 1", stage: "group", home: "Iconic", away: "Moshe FC" },
  { no: 24, date: "2027-01-18", time: "23:00", field: "Field 1", stage: "group", home: "Inter de Halifax", away: "Banu Umayyah" },
  { no: 25, date: "2027-01-21", time: "23:00", field: "Field 3", stage: "group", home: "Shaheen FC", away: "CICrack FC" },
  { no: 26, date: "2027-01-28", time: null, field: null, stage: "semi", home: "A1", away: "B2" },
  { no: 27, date: "2027-01-25", time: null, field: null, stage: "semi", home: "A2", away: "B1" },
  { no: 28, date: "2027-02-03", time: null, field: null, stage: "final", home: "Winner SF1", away: "Winner SF2" },
];

/**
 * Creates (or completes) the Winter 2026 season: groups, the 10 teams and all 28 fixtures.
 * Safe to run more than once — existing teams and fixtures are reused, never duplicated.
 */
export async function importWinter2026() {
  let season = await db.query.seasons.findFirst({
    where: and(eq(seasons.name, WINTER_2026.name), eq(seasons.label, WINTER_2026.label)),
  });
  if (!season) {
    [season] = await db.insert(seasons).values({ ...WINTER_2026, isActive: true }).returning();
  } else {
    await db
      .update(seasons)
      .set({ startsOn: season.startsOn ?? WINTER_2026.startsOn, paymentDeadline: season.paymentDeadline ?? WINTER_2026.paymentDeadline, isActive: true })
      .where(eq(seasons.id, season.id));
  }
  await db.update(seasons).set({ isActive: false }).where(ne(seasons.id, season.id));

  const groupIds: Record<string, number> = {};
  for (const [i, g] of (["A", "B"] as const).entries()) {
    const existing = await db.query.groups.findFirst({ where: and(eq(groups.seasonId, season.id), eq(groups.name, g)) });
    groupIds[g] = existing?.id ?? (await db.insert(groups).values({ seasonId: season.id, name: g, sortOrder: i }).returning())[0].id;
  }

  const teamIds: Record<string, number> = {};
  let teamsCreated = 0;
  for (const t of WINTER_2026_TEAMS) {
    const existing = await db.query.teams.findFirst({ where: and(eq(teams.seasonId, season.id), sql`lower(${teams.name}) = ${t.name.toLowerCase()}`) });
    if (existing) {
      teamIds[t.name] = existing.id;
      if (!existing.groupId) await db.update(teams).set({ groupId: groupIds[t.group] }).where(eq(teams.id, existing.id));
    } else {
      const [row] = await db
        .insert(teams)
        .values({ seasonId: season.id, groupId: groupIds[t.group], name: t.name, shortName: t.short, primaryColor: t.c1, secondaryColor: t.c2, waiverToken: token(), captainToken: token() })
        .returning();
      teamIds[t.name] = row.id;
      teamsCreated++;
    }
  }

  const existingMatches = await db.query.matches.findMany({ where: eq(matches.seasonId, season.id) });
  const groupOf = (name: string) => groupIds[WINTER_2026_TEAMS.find((t) => t.name === name)!.group];
  let matchesCreated = 0;
  let knockoutRound = 0;
  for (const f of WINTER_2026_FIXTURES) {
    const knockout = f.stage === "semi" || f.stage === "final";
    const round = f.stage === "semi" ? ++knockoutRound : null;
    const homeId = knockout ? null : teamIds[f.home];
    const awayId = knockout ? null : teamIds[f.away];
    const exists = existingMatches.some((m) =>
      knockout
        ? m.stage === f.stage && (f.stage === "final" || m.round === round)
        : m.stage === f.stage && ((m.homeTeamId === homeId && m.awayTeamId === awayId) || (m.homeTeamId === awayId && m.awayTeamId === homeId)),
    );
    if (exists) continue;
    await db.insert(matches).values({
      seasonId: season.id,
      stage: f.stage,
      groupId: f.stage === "group" ? groupOf(f.home) : null,
      round,
      homeTeamId: homeId,
      awayTeamId: awayId,
      homeLabel: knockout ? f.home : null,
      awayLabel: knockout ? f.away : null,
      kickoffAt: localToUtc(f.date, f.time ?? "12:00"),
      timeTbc: f.time === null,
      field: f.field,
      halfLength: f.stage === "final" ? 30 : 25,
      notes: `Match ${f.no}`,
    });
    matchesCreated++;
  }
  return { seasonId: season.id, teamsCreated, matchesCreated };
}

// ── Keep the live schedule in line with the official one ───────────────

export type ScheduleDiff = { no: number; label: string; changes: string[]; kind: "fix" | "add" | "played" };
export type ScheduleSync = { diffs: ScheduleDiff[]; extras: { id: number; label: string }[]; applied: boolean; refsCleared: number };

/**
 * Compares the active season's games with WINTER_2026_FIXTURES and (unless `dryRun`) fixes every unplayed
 * game: teams, date, time, field, stage, group and "Match N". Games are paired by their two teams, so
 * results, events and lineups stay with the right game. Referees stay with their TIME SLOT (date + time
 * + field): a game that moves takes the referee who already had its new slot. Played games are never
 * changed; games that aren't on the official schedule are listed, and removed only with `removeExtras`.
 */
export async function syncWinter2026(dryRun: boolean, removeExtras = false): Promise<ScheduleSync> {
  const season = await db.query.seasons.findFirst({ where: eq(seasons.isActive, true) });
  if (!season) return { diffs: [], extras: [], applied: false, refsCleared: 0 };
  const teamRows = await db.query.teams.findMany({ where: eq(teams.seasonId, season.id) });
  const groupRows = await db.query.groups.findMany({ where: eq(groups.seasonId, season.id) });
  const tid = (name: string) => teamRows.find((t) => t.name.trim().toLowerCase() === name.toLowerCase())?.id ?? null;
  const tname = (id: number | null) => teamRows.find((t) => t.id === id)?.name ?? "TBD";
  const gid = (name: string) => {
    const g = WINTER_2026_TEAMS.find((t) => t.name === name)?.group;
    return groupRows.find((x) => x.name === g)?.id ?? null;
  };
  const all = await db.query.matches.findMany({ where: eq(matches.seasonId, season.id) });
  const unplayed = (m: (typeof all)[number]) => m.status === "scheduled";
  const slot = (at: Date | null, field: string | null) => `${at?.getTime() ?? "tbc"}|${(field ?? "").toLowerCase()}`;
  const refBySlot = new Map(all.filter((m) => unplayed(m) && m.refereeId).map((m) => [slot(m.kickoffAt, m.field), m.refereeId]));
  const fmt = (d: Date | null, tbc: boolean) => (d ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Halifax", month: "short", day: "numeric", ...(tbc ? {} : { hour: "numeric", minute: "2-digit" }) }).format(d) : "TBC");

  const claimed = new Set<number>();
  const diffs: ScheduleDiff[] = [];
  const updates: { id: number; set: Partial<(typeof all)[number]> }[] = [];
  const inserts: (typeof matches.$inferInsert)[] = [];
  let semi = 0;
  for (const f of WINTER_2026_FIXTURES) {
    const knockout = f.stage === "semi" || f.stage === "final";
    const round = f.stage === "semi" ? ++semi : null;
    const h = knockout ? null : tid(f.home);
    const a = knockout ? null : tid(f.away);
    if (!knockout && (!h || !a)) {
      diffs.push({ no: f.no, label: `${f.home} v ${f.away}`, changes: ["Team name not found in this season; check the team names"], kind: "played" });
      continue;
    }
    const m = all.find((x) =>
      !claimed.has(x.id) &&
      (knockout
        ? x.stage === f.stage && (f.stage === "final" || x.round === round)
        : x.stage !== "semi" && x.stage !== "final" && ((x.homeTeamId === h && x.awayTeamId === a) || (x.homeTeamId === a && x.awayTeamId === h))),
    );
    const want = {
      kickoffAt: localToUtc(f.date, f.time ?? "12:00"),
      timeTbc: f.time === null,
      field: f.field,
      stage: f.stage,
      groupId: f.stage === "group" ? gid(f.home) : null,
      notes: `Match ${f.no}`,
      ...(knockout ? {} : { homeTeamId: h, awayTeamId: a }),
    };
    const label = `Match ${f.no} · ${f.home} v ${f.away}`;
    if (!m) {
      diffs.push({ no: f.no, label, changes: [`Missing: will be added on ${fmt(want.kickoffAt, want.timeTbc)}${f.field ? `, ${f.field}` : ""}`], kind: "add" });
      inserts.push({ seasonId: season.id, ...want, round, homeLabel: knockout ? f.home : null, awayLabel: knockout ? f.away : null, halfLength: f.stage === "final" ? 30 : 25 });
      continue;
    }
    claimed.add(m.id);
    const changes: string[] = [];
    if (m.kickoffAt?.getTime() !== want.kickoffAt.getTime() || m.timeTbc !== want.timeTbc) changes.push(`When: ${fmt(m.kickoffAt, m.timeTbc)} → ${fmt(want.kickoffAt, want.timeTbc)}`);
    if ((m.field ?? null) !== want.field) changes.push(`Field: ${m.field ?? "none"} → ${want.field ?? "TBC"}`);
    if (m.stage !== want.stage) changes.push(`Type: ${m.stage} → ${want.stage}`);
    else if (m.groupId !== want.groupId) changes.push("Group corrected");
    if (!knockout && m.homeTeamId !== h) changes.push(`Home/away order: ${tname(m.homeTeamId)} v ${tname(m.awayTeamId)} → ${f.home} v ${f.away}`);
    if ((m.notes ?? "") !== want.notes && !(m.notes ?? "").startsWith(want.notes)) changes.push(`Number: ${m.notes || "none"} → ${want.notes}`);
    if (!changes.length) continue;
    if (!unplayed(m)) {
      diffs.push({ no: f.no, label, changes: [`Already ${m.status}, left as it is (${changes.join("; ")})`], kind: "played" });
      continue;
    }
    diffs.push({ no: f.no, label, changes, kind: "fix" });
    const moved = slot(m.kickoffAt, m.field) !== slot(want.kickoffAt, want.field);
    updates.push({ id: m.id, set: { ...want, ...(moved ? { refereeId: refBySlot.get(slot(want.kickoffAt, want.field)) ?? null } : {}) } });
  }
  const extras = all
    .filter((m) => !claimed.has(m.id) && m.status !== "cancelled")
    .map((m) => ({ id: m.id, label: `${fmt(m.kickoffAt, m.timeTbc)} · ${m.homeTeamId ? tname(m.homeTeamId) : (m.homeLabel ?? "TBD")} v ${m.awayTeamId ? tname(m.awayTeamId) : (m.awayLabel ?? "TBD")}${m.status !== "scheduled" ? ` (${m.status})` : ""}` }));

  if (dryRun) return { diffs, extras, applied: false, refsCleared: 0 };

  for (const u of updates) await db.update(matches).set(u.set).where(eq(matches.id, u.id));
  if (inserts.length) await db.insert(matches).values(inserts);
  if (removeExtras) {
    for (const x of extras) {
      const m = all.find((y) => y.id === x.id)!;
      if (m.status === "scheduled") await db.delete(matches).where(eq(matches.id, m.id));
    }
  }
  // A captain who also referees never keeps their own team's game.
  const cleared = await db.execute(sql`UPDATE matches SET referee_id = NULL WHERE season_id = ${season.id} AND status = 'scheduled'
    AND referee_id IN (SELECT u.id FROM users u WHERE u.role = 'team' AND u.team_id IN (matches.home_team_id, matches.away_team_id))`);
  const refsCleared = (cleared as unknown as { rowCount?: number; affectedRows?: number }).rowCount ?? (cleared as unknown as { affectedRows?: number }).affectedRows ?? 0;
  return { diffs, extras, applied: true, refsCleared };
}
