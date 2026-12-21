"use server";

import { and, count, eq, ilike, inArray, ne, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  deductions, groups, matchEvents, matches, players, seasons, teams, users, waivers,
  type EventType, type MatchStage, type MatchStatus, type PlayerStatus, type Role,
} from "@/db/schema";
import { audit, hashPassword, requireAdmin } from "@/lib/auth";
import { LEAGUE, siteUrl } from "@/lib/league";
import { getStandings, recalcScore } from "@/lib/queries";
import { mailReady, sendMail } from "@/lib/mail";
import { makeResetToken } from "@/lib/reset-token";
import { newPassword } from "@/lib/temp-password";
import { validImage } from "@/lib/images";
import { newPasswordMail } from "@/lib/mail-templates";
import { importWinter2026 } from "@/lib/schedule-2026";
import { ageOn, localToUtc, parseLocalInput } from "@/lib/time";
import { bool, initials, optInt, optStr, str, token, type ActionResult } from "@/lib/utils";

const refresh = () => revalidatePath("/", "layout");


// =============================================================== seasons & groups

export async function saveSeason(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = optInt(fd, "id");
  const values = {
    name: str(fd, "name"),
    label: str(fd, "label"),
    startsOn: optStr(fd, "startsOn"),
    paymentDeadline: optStr(fd, "paymentDeadline"),
    venue: str(fd, "venue") || LEAGUE.venue,
    qualifiersPerGroup: Math.max(1, optInt(fd, "qualifiersPerGroup") ?? 2),
    crossoverWinPoints: Math.max(0, optInt(fd, "crossoverWinPoints") ?? 1),
    crossoverDrawPoints: Math.max(0, optInt(fd, "crossoverDrawPoints") ?? 0),
    isActive: bool(fd, "isActive"),
  };
  if (!values.name) return { error: "Season name is required." };
  let seasonId = id;
  if (id) await db.update(seasons).set(values).where(eq(seasons.id, id));
  else {
    const [s] = await db.insert(seasons).values(values).returning();
    seasonId = s.id;
    await db.insert(groups).values([
      { seasonId: s.id, name: "A", sortOrder: 0 },
      { seasonId: s.id, name: "B", sortOrder: 1 },
    ]);
  }
  if (values.isActive && seasonId) await db.update(seasons).set({ isActive: false }).where(ne(seasons.id, seasonId));
  await audit(me.id, id ? "season.update" : "season.create", values);
  refresh();
  if (!id) redirect(`/admin/season?id=${seasonId}`);
  return { ok: "Season saved." };
}

export async function addGroup(seasonId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const name = str(fd, "name");
  if (!name) return { error: "Group name is required." };
  const [{ n }] = await db.select({ n: count() }).from(groups).where(eq(groups.seasonId, seasonId));
  await db.insert(groups).values({ seasonId, name, sortOrder: n });
  refresh();
  return { ok: `Group ${name} added.` };
}

export async function deleteGroup(id: number) {
  const me = await requireAdmin();
  await db.delete(groups).where(eq(groups.id, id));
  await audit(me.id, "group.delete", { id });
  refresh();
}

// =============================================================== teams

export async function saveTeam(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = optInt(fd, "id");
  const name = str(fd, "name");
  if (!name) return { error: "Team name is required." };
  let logo: string | null;
  try {
    logo = validImage(optStr(fd, "logo"));
  } catch (e) {
    return { error: (e as Error).message };
  }
  const values = {
    name,
    shortName: (str(fd, "shortName") || initials(name)).toUpperCase().slice(0, 4),
    primaryColor: str(fd, "primaryColor") || "#FFC21A",
    secondaryColor: str(fd, "secondaryColor") || "#0B0B0E",
    groupId: optInt(fd, "groupId"),
    captainName: optStr(fd, "captainName"),
    contactEmail: optStr(fd, "contactEmail"),
    contactPhone: optStr(fd, "contactPhone"),
    amountPaid: optInt(fd, "amountPaid") ?? 0,
    notes: optStr(fd, "notes"),
    logo,
  };
  if (id) {
    await db.update(teams).set(values).where(eq(teams.id, id));
    await audit(me.id, "team.update", { id, name });
    refresh();
    return { ok: "Team saved." };
  }
  const seasonId = optInt(fd, "seasonId");
  if (!seasonId) return { error: "No active season. Create one first." };
  const [t] = await db.insert(teams).values({ ...values, seasonId, waiverToken: token(), captainToken: token() }).returning();
  await audit(me.id, "team.create", { id: t.id, name });
  refresh();
  redirect(`/admin/teams/${t.id}`);
}

export async function deleteTeam(id: number) {
  const me = await requireAdmin();
  const t = await db.query.teams.findFirst({ where: eq(teams.id, id) });
  await db.delete(teams).where(eq(teams.id, id));
  await audit(me.id, "team.delete", { id, name: t?.name });
  refresh();
  redirect("/admin/teams");
}

export async function rotateTeamWaiverLink(id: number) {
  const me = await requireAdmin();
  await db.update(teams).set({ waiverToken: token() }).where(eq(teams.id, id));
  await audit(me.id, "team.waiver_link_reset", { id });
  refresh();
}

export async function rotateCaptainLink(id: number) {
  const me = await requireAdmin();
  await db.update(teams).set({ captainToken: token() }).where(eq(teams.id, id));
  await audit(me.id, "team.captain_link_reset", { id });
  refresh();
}

// =============================================================== players

async function checkRosterRules(teamId: number, playerId: number | null, dob: string | null) {
  const roster = await db.query.players.findMany({ where: eq(players.teamId, teamId) });
  const others = roster.filter((p) => p.id !== playerId);
  if (!playerId && others.length >= LEAGUE.roster.max) return `Roster is full (${LEAGUE.roster.max} players max).`;
  if (dob && ageOn(dob) < 17) {
    const u17 = others.filter((p) => p.dateOfBirth && ageOn(p.dateOfBirth) < 17);
    if (u17.length) return `Only one player under 17 is allowed per team (${u17[0].firstName} ${u17[0].lastName} is already registered).`;
  }
  return null;
}

export async function savePlayer(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = optInt(fd, "id");
  const teamId = optInt(fd, "teamId");
  if (!teamId) return { error: "Team is required." };
  const firstName = str(fd, "firstName");
  const lastName = str(fd, "lastName");
  if (!firstName || !lastName) return { error: "First and last name are required." };
  const jerseyNumber = optInt(fd, "jerseyNumber");
  if (jerseyNumber == null || jerseyNumber < 0 || jerseyNumber > 99) return { error: "Shirt number is required (0–99)." };
  let photo: string | null;
  try {
    photo = validImage(optStr(fd, "photo"), 300);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const dateOfBirth = optStr(fd, "dateOfBirth");
  const problem = await checkRosterRules(teamId, id, dateOfBirth);
  if (problem) return { error: problem };

  const values = {
    teamId,
    firstName,
    lastName,
    jerseyNumber,
    position: optStr(fd, "position"),
    dateOfBirth,
    email: optStr(fd, "email"),
    phone: optStr(fd, "phone"),
    photo,
    isCaptain: bool(fd, "isCaptain"),
    status: (str(fd, "status") || "active") as PlayerStatus,
    statusNote: optStr(fd, "statusNote"),
  };
  let pid = id;
  if (id) await db.update(players).set(values).where(eq(players.id, id));
  else {
    const [p] = await db.insert(players).values({ ...values, waiverToken: token() }).returning();
    pid = p.id;
  }
  if (values.isCaptain && pid) {
    await db.update(players).set({ isCaptain: false }).where(and(eq(players.teamId, teamId), ne(players.id, pid)));
    await db.update(teams).set({ captainName: `${firstName} ${lastName}` }).where(eq(teams.id, teamId));
  }
  await audit(me.id, id ? "player.update" : "player.create", { id: pid, name: `${firstName} ${lastName}`, status: values.status });
  refresh();
  return { ok: id ? "Player saved." : `${firstName} added.` };
}

/** Quick roster entry: one player per line, e.g. "10, Jamal Ahmed" or "Jamal Ahmed". */
export async function bulkAddPlayers(teamId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const lines = str(fd, "lines").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { error: "Paste at least one name." };
  const [{ n }] = await db.select({ n: count() }).from(players).where(eq(players.teamId, teamId));
  if (n + lines.length > LEAGUE.roster.max) return { error: `That would exceed the ${LEAGUE.roster.max}-player roster limit (currently ${n}).` };
  const rows = lines.map((l) => {
    const m = l.match(/^#?(\d{1,2})\s*[,.\-–:]?\s+(.+)$/);
    const num = m ? parseInt(m[1], 10) : null;
    const name = (m ? m[2] : l).replace(/\s+/g, " ").trim();
    const [first, ...rest] = name.split(" ");
    return { teamId, firstName: first, lastName: rest.join(" ") || "-", jerseyNumber: num, waiverToken: token() };
  });
  await db.insert(players).values(rows);
  await audit(me.id, "player.bulk_create", { teamId, count: rows.length });
  refresh();
  return { ok: `Added ${rows.length} player(s).` };
}

export async function deletePlayer(id: number) {
  const me = await requireAdmin();
  const p = await db.query.players.findFirst({ where: eq(players.id, id) });
  await db.delete(players).where(eq(players.id, id));
  await audit(me.id, "player.delete", { id, name: p ? `${p.firstName} ${p.lastName}` : null });
  refresh();
}

export async function setPlayerStatus(id: number, status: PlayerStatus) {
  const me = await requireAdmin();
  await db.update(players).set({ status, statusNote: status === "active" ? null : undefined }).where(eq(players.id, id));
  await audit(me.id, "player.status", { id, status });
  refresh();
}

export async function voidWaiver(playerId: number) {
  const me = await requireAdmin();
  await db.delete(waivers).where(eq(waivers.playerId, playerId));
  await db.update(players).set({ waiverToken: token() }).where(eq(players.id, playerId));
  await audit(me.id, "waiver.void", { playerId });
  refresh();
}

// =============================================================== matches

export async function saveMatch(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = optInt(fd, "id");
  const homeTeamId = optInt(fd, "homeTeamId");
  const awayTeamId = optInt(fd, "awayTeamId");
  if (homeTeamId && homeTeamId === awayTeamId) return { error: "A team can't play itself." };
  const stage = (str(fd, "stage") || "group") as MatchStage;
  const values = {
    stage,
    groupId: stage === "group" ? optInt(fd, "groupId") : null,
    round: optInt(fd, "round"),
    homeTeamId,
    awayTeamId,
    homeLabel: optStr(fd, "homeLabel"),
    awayLabel: optStr(fd, "awayLabel"),
    kickoffAt: parseLocalInput(str(fd, "kickoffAt")),
    timeTbc: bool(fd, "timeTbc"),
    field: optStr(fd, "field"),
    refereeId: optInt(fd, "refereeId"),
    halfLength: optInt(fd, "halfLength") ?? (stage === "final" ? 30 : 25),
    notes: optStr(fd, "notes"),
    status: (str(fd, "status") || "scheduled") as MatchStatus,
    updatedAt: new Date(),
  };
  if (stage === "group" && !values.groupId && homeTeamId) {
    const t = await db.query.teams.findFirst({ where: eq(teams.id, homeTeamId) });
    values.groupId = t?.groupId ?? null;
  }
  if (id) {
    await db.update(matches).set(values).where(eq(matches.id, id));
    if (fd.has("homeScore")) {
      const hs = optInt(fd, "homeScore"), as = optInt(fd, "awayScore");
      const hp = optInt(fd, "homePens"), ap = optInt(fd, "awayPens");
      await db.update(matches).set({ homeScore: hs ?? 0, awayScore: as ?? 0, homePens: hp, awayPens: ap }).where(eq(matches.id, id));
    }
    await audit(me.id, "match.update", { id, status: values.status });
    refresh();
    return { ok: "Match saved." };
  }
  const seasonId = optInt(fd, "seasonId");
  if (!seasonId) return { error: "No active season." };
  const [m] = await db.insert(matches).values({ ...values, seasonId }).returning();
  await audit(me.id, "match.create", { id: m.id });
  refresh();
  redirect(`/admin/matches/${m.id}`);
}

export async function deleteMatch(id: number) {
  const me = await requireAdmin();
  await db.delete(matches).where(eq(matches.id, id));
  await audit(me.id, "match.delete", { id });
  refresh();
  redirect("/admin/matches");
}

/** A forfeit's own deductions: linked to the match and worded as a no-show/forfeit, so other penalties on the same match stay. */
function forfeitDeductions(matchId: number) {
  return and(eq(deductions.matchId, matchId), or(ilike(deductions.reason, "%no-show%"), ilike(deductions.reason, "%no show%"), ilike(deductions.reason, "%missed match%"), ilike(deductions.reason, "%forfeit%")));
}

/**
 * Record a no-show / forfeit: 3–0 to the opponent and a points deduction (handbook: 3).
 * Safe to apply again: it replaces the forfeit's earlier deduction instead of stacking another one.
 */
export async function recordForfeit(matchId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const side = str(fd, "side");
  if (side !== "home" && side !== "away" && side !== "both") return { error: "Choose which team didn't show up." };
  const m = await db.query.matches.findFirst({ where: eq(matches.id, matchId), with: { homeTeam: true, awayTeam: true } });
  if (!m) return { error: "Match not found." };
  const pts = Math.max(0, optInt(fd, "deduct") ?? 0);
  let reason = str(fd, "reason") || "Missed match (no-show)";
  if (!/no.?show|missed match|forfeit/i.test(reason)) reason = `Forfeit: ${reason}`;

  await db.update(matches).set({ forfeitBy: side, status: "finished", endedAt: m.endedAt ?? new Date(), updatedAt: new Date() }).where(eq(matches.id, matchId));
  await recalcScore(matchId);
  await db.delete(deductions).where(forfeitDeductions(matchId));
  const offenders = (side === "both" ? [m.homeTeamId, m.awayTeamId] : [side === "home" ? m.homeTeamId : m.awayTeamId]).filter((t): t is number => !!t);
  if (pts > 0) {
    for (const teamId of offenders) await db.insert(deductions).values({ seasonId: m.seasonId, teamId, matchId, points: pts, reason, createdBy: me.id });
  }
  await audit(me.id, "match.forfeit", { matchId, side, deduct: pts });
  refresh();
  const homeName = m.homeTeam?.name ?? "Home", awayName = m.awayTeam?.name ?? "Away";
  const result = side === "both" ? "0–0, a loss for both teams" : side === "home" ? `${awayName} win 3–0` : `${homeName} win 3–0`;
  const ded = pts > 0 ? ` and −${pts} point${pts === 1 ? "" : "s"} for ${side === "both" ? "each team" : side === "home" ? homeName : awayName}` : "";
  return { ok: `Saved: ${result}${ded}.` };
}

/** Undo a forfeit: the match goes back to its recorded score, and the forfeit's deduction is removed. */
export async function clearForfeit(matchId: number): Promise<ActionResult> {
  const me = await requireAdmin();
  await db.update(matches).set({ forfeitBy: null, updatedAt: new Date() }).where(eq(matches.id, matchId));
  await recalcScore(matchId);
  await db.delete(deductions).where(forfeitDeductions(matchId));
  await audit(me.id, "match.forfeit_cleared", { matchId });
  refresh();
  return { ok: "Forfeit removed." };
}

function roundRobin<T>(items: T[]): [T, T][][] {
  const list: (T | null)[] = [...items];
  if (list.length % 2) list.push(null);
  const n = list.length;
  const rounds: [T, T][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [T, T][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i], b = list[n - 1 - i];
      if (a && b) pairs.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(pairs);
    list.splice(1, 0, list.pop()!);
  }
  return rounds;
}

/** Generates round-robin group fixtures and assigns them to nights/kick-off slots. */
export async function generateFixtures(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const seasonId = optInt(fd, "seasonId");
  if (!seasonId) return { error: "No active season." };
  const startDate = str(fd, "startDate");
  if (!startDate) return { error: "Pick a start date." };
  const weekdays = fd.getAll("weekdays").map(Number);
  const slots = fd.getAll("slots").map(String);
  if (!weekdays.length) return { error: "Pick at least one match night." };
  if (!slots.length) return { error: "Pick at least one kick-off time." };
  const field = optStr(fd, "field");
  const replace = bool(fd, "replace");

  const groupList = await db.query.groups.findMany({ where: eq(groups.seasonId, seasonId) });
  const teamList = await db.query.teams.findMany({ where: eq(teams.seasonId, seasonId) });

  // Build per-group rounds, then interleave groups round by round.
  const perGroup = groupList
    .map((g) => ({ g, rounds: roundRobin(teamList.filter((t) => t.groupId === g.id)) }))
    .filter((x) => x.rounds.length);
  if (!perGroup.length) return { error: "Assign at least two teams to a group first." };

  const queue: { groupId: number; round: number; home: number; away: number }[] = [];
  const maxRounds = Math.max(...perGroup.map((x) => x.rounds.length));
  for (let r = 0; r < maxRounds; r++)
    for (const { g, rounds } of perGroup)
      for (const [h, a] of rounds[r] ?? []) queue.push({ groupId: g.id, round: r + 1, home: h.id, away: a.id });

  if (replace) {
    const old = await db.query.matches.findMany({ where: and(eq(matches.seasonId, seasonId), eq(matches.stage, "group"), eq(matches.status, "scheduled")) });
    if (old.length) await db.delete(matches).where(inArray(matches.id, old.map((m) => m.id)));
  }

  // Walk the calendar from the start date, filling slots; a team never plays twice on the same night.
  const rows: (typeof matches.$inferInsert)[] = [];
  const day = new Date(`${startDate}T12:00:00Z`);
  let guard = 0;
  while (queue.length && guard++ < 400) {
    if (weekdays.includes(day.getUTCDay())) {
      const key = day.toISOString().slice(0, 10);
      const busy = new Set<number>();
      for (const slot of [...slots].sort()) {
        const idx = queue.findIndex((q) => !busy.has(q.home) && !busy.has(q.away));
        if (idx === -1) break;
        const q = queue.splice(idx, 1)[0];
        busy.add(q.home).add(q.away);
        rows.push({ seasonId, stage: "group", groupId: q.groupId, round: q.round, homeTeamId: q.home, awayTeamId: q.away, kickoffAt: localToUtc(key, slot), field, halfLength: 25 });
      }
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  if (rows.length) await db.insert(matches).values(rows);
  await audit(me.id, "fixtures.generate", { count: rows.length, startDate });
  refresh();
  return { ok: `Created ${rows.length} group-stage fixtures${queue.length ? ` (${queue.length} could not be placed — add more nights/slots)` : ""}.` };
}

/**
 * Knockouts. Creates semi-finals (A1 v B2, A2 v B1 — or 1v4, 2v3 with one group) and a final if they don't exist,
 * otherwise fills in TBD teams: semis from the current table, the final from the semi-final winners.
 */
export async function createKnockouts(seasonId: number) {
  const me = await requireAdmin();
  const tables = await getStandings(seasonId);
  const pairs: [number | null, number | null, string, string][] = [];
  if (tables.length >= 2) {
    const [a, b] = tables;
    pairs.push([a.rows[0]?.team.id ?? null, b.rows[1]?.team.id ?? null, `${a.group.name}1`, `${b.group.name}2`]);
    pairs.push([a.rows[1]?.team.id ?? null, b.rows[0]?.team.id ?? null, `${a.group.name}2`, `${b.group.name}1`]);
  } else if (tables.length === 1) {
    const r = tables[0].rows;
    pairs.push([r[0]?.team.id ?? null, r[3]?.team.id ?? null, "1st", "4th"]);
    pairs.push([r[1]?.team.id ?? null, r[2]?.team.id ?? null, "2nd", "3rd"]);
  }
  const all = await db.query.matches.findMany({ where: eq(matches.seasonId, seasonId) });
  const semis = all.filter((m) => m.stage === "semi").sort((x, y) => (x.round ?? 0) - (y.round ?? 0) || x.id - y.id);
  const final = all.find((m) => m.stage === "final");

  if (!semis.length) {
    for (const [i, [h, a, hl, al]] of pairs.entries())
      await db.insert(matches).values({ seasonId, stage: "semi", round: i + 1, homeTeamId: h, awayTeamId: a, homeLabel: hl, awayLabel: al, halfLength: 25 });
  } else {
    for (const [i, m] of semis.entries()) {
      const p = pairs[i];
      if (p && m.status === "scheduled" && (!m.homeTeamId || !m.awayTeamId))
        await db.update(matches).set({ homeTeamId: m.homeTeamId ?? p[0], awayTeamId: m.awayTeamId ?? p[1], updatedAt: new Date() }).where(eq(matches.id, m.id));
    }
  }
  if (!final) {
    await db.insert(matches).values({ seasonId, stage: "final", homeLabel: "Winner SF1", awayLabel: "Winner SF2", halfLength: 30 });
  } else if (final.status === "scheduled" && semis.length >= 2) {
    const winner = (m: (typeof semis)[number]) => {
      if (m.status !== "finished") return null;
      if (m.homeScore !== m.awayScore) return m.homeScore > m.awayScore ? m.homeTeamId : m.awayTeamId;
      if (m.homePens != null && m.awayPens != null && m.homePens !== m.awayPens) return m.homePens > m.awayPens ? m.homeTeamId : m.awayTeamId;
      return null;
    };
    await db
      .update(matches)
      .set({ homeTeamId: final.homeTeamId ?? winner(semis[0]), awayTeamId: final.awayTeamId ?? winner(semis[1]), updatedAt: new Date() })
      .where(eq(matches.id, final.id));
  }
  await audit(me.id, "knockouts.update", { seasonId });
  refresh();
}

// =============================================================== discipline

/** Points adjustment: take points away (kind "deduct") or award extra points (kind "bonus", stored as a negative deduction). */
export async function addDeduction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const teamId = optInt(fd, "teamId");
  const amount = Math.abs(optInt(fd, "points") ?? 0);
  const bonus = str(fd, "kind") === "bonus";
  const reason = str(fd, "reason");
  if (!teamId || !amount || !reason) return { error: "Team, points and reason are required." };
  const t = await db.query.teams.findFirst({ where: eq(teams.id, teamId) });
  if (!t) return { error: "Team not found." };
  const points = bonus ? -amount : amount;
  await db.insert(deductions).values({ seasonId: t.seasonId, teamId, points, reason, matchId: optInt(fd, "matchId"), createdBy: me.id });
  await audit(me.id, bonus ? "points.bonus" : "deduction.add", { team: t.name, points: amount, reason });
  refresh();
  return { ok: bonus ? `+${amount} point${amount === 1 ? "" : "s"} added for ${t.name}.` : `−${amount} point${amount === 1 ? "" : "s"} taken from ${t.name}.` };
}

export async function deleteDeduction(id: number) {
  const me = await requireAdmin();
  await db.delete(deductions).where(eq(deductions.id, id));
  await audit(me.id, "deduction.delete", { id });
  refresh();
}

// =============================================================== users

export async function saveUser(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = optInt(fd, "id");
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const role = (str(fd, "role") || "referee") as Role;
  const password = str(fd, "password");
  const active = id ? bool(fd, "active") : true;
  if (!name || !email.includes("@")) return { error: "Name and a valid email are required." };
  if (!["admin", "referee", "team"].includes(role)) return { error: "Invalid role." };
  if (role === "team" && !optInt(fd, "teamId")) return { error: "Pick the team this manager belongs to." };
  const invite = !id && !password && mailReady();
  if (!id && !invite && password.length < 8) return { error: "Set a password of at least 8 characters." };
  if (id && password && password.length < 8) return { error: "New password must be at least 8 characters." };

  const clash = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (clash && clash.id !== id) return { error: "Another account already uses that email." };

  if (id === me.id && (role !== "admin" || !active)) return { error: "You can't remove your own admin access." };

  const values = { name, email, role, phone: optStr(fd, "phone"), active, teamId: role === "team" ? optInt(fd, "teamId") : null };
  if (id) {
    await db.update(users).set({ ...values, ...(password ? { passwordHash: await hashPassword(password) } : {}) }).where(eq(users.id, id));
    await audit(me.id, "user.update", { id, email, role, active, passwordReset: !!password });
    refresh();
    return { ok: "User saved." };
  }
  const [created] = await db.insert(users).values({ ...values, passwordHash: await hashPassword(invite ? token(24) : password) }).returning();
  await audit(me.id, "user.create", { email, role, invited: invite });
  refresh();
  if (invite) {
    const r = await sendMail({
      to: email,
      subject: `You're on the Wise SFL ${role === "admin" ? "admin" : role} team`,
      heading: `Welcome, ${name.split(" ")[0]}!`,
      lines: [
        `${me.name} has created a Wise SFL ${role} account for you (${email}).`,
        role === "referee" ? "You'll use it on matchdays to run the clock and record goals and cards from your phone." : "You'll use it to run the league.",
        "Choose your password with the button below. The link works for 48 hours.",
      ],
      cta: { label: "Set my password", url: `${siteUrl()}/reset?t=${makeResetToken(created, 48)}` },
    });
    return "ok" in r ? { ok: `Invite emailed to ${email}.` } : { error: `Account created, but the email failed: ${r.error} Set a password for them instead.` };
  }
  return { ok: `${name} can now sign in as ${role}.` };
}

// =============================================================== maintenance

const EVENT_TYPES: EventType[] = ["goal", "penalty_goal", "own_goal", "yellow", "red"];

/** A red card from this match suspends the player; removing it lifts that suspension (if no other red in the match remains). */
async function syncRedSuspension(matchId: number, playerId: number | null | undefined) {
  if (!playerId) return;
  const red = await db.query.matchEvents.findFirst({ where: and(eq(matchEvents.matchId, matchId), eq(matchEvents.playerId, playerId), eq(matchEvents.type, "red")) });
  const p = await db.query.players.findFirst({ where: eq(players.id, playerId) });
  if (!p) return;
  const fromThisMatch = p.statusNote?.includes(`match #${matchId} `);
  if (red && p.status === "active") {
    await db.update(players).set({ status: "suspended", statusNote: `Red card in match #${matchId} — suspension length to be set by referee/admin` }).where(eq(players.id, playerId));
  } else if (!red && p.status === "suspended" && fromThisMatch) {
    await db.update(players).set({ status: "active", statusNote: null }).where(eq(players.id, playerId));
  }
}

/**
 * Admin: add a goal or card to a match, or correct one (type, team, player, minute).
 * "side" is the team the player plays for; an own goal is credited to the other team, as in the referee console.
 */
export async function saveEventAdmin(matchId: number, eventId: number | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const m = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!m || !m.homeTeamId || !m.awayTeamId) return { error: "This match doesn't have both teams yet." };
  const type = str(fd, "type") as EventType;
  if (!EVENT_TYPES.includes(type)) return { error: "Pick what happened." };
  let side = str(fd, "side");
  const playerId = optInt(fd, "playerId");
  if (playerId) {
    const p = await db.query.players.findFirst({ where: eq(players.id, playerId) });
    if (!p || (p.teamId !== m.homeTeamId && p.teamId !== m.awayTeamId)) return { error: "That player isn't on either team." };
    side = p.teamId === m.homeTeamId ? "home" : "away"; // the player decides the team
  }
  if (side !== "home" && side !== "away") return { error: "Pick the team." };
  const own = side === "home" ? m.homeTeamId : m.awayTeamId;
  const other = side === "home" ? m.awayTeamId : m.homeTeamId;
  const teamId = type === "own_goal" ? other : own;
  const rawMin = str(fd, "minute");
  const minute = rawMin === "" ? null : Math.max(0, Math.min(130, Math.round(Number(rawMin))));
  if (minute !== null && !Number.isFinite(minute)) return { error: "The minute must be a number, or leave it empty if unknown." };

  let before: { playerId: number | null } | undefined;
  if (eventId) {
    const e = await db.query.matchEvents.findFirst({ where: and(eq(matchEvents.id, eventId), eq(matchEvents.matchId, matchId)) });
    if (!e) return { error: "That event no longer exists." };
    before = e;
    await db.update(matchEvents).set({ type, teamId, playerId: playerId ?? null, minute }).where(eq(matchEvents.id, eventId));
  } else {
    await db.insert(matchEvents).values({ matchId, teamId, playerId: playerId ?? null, type, minute, note: "Added by admin", createdBy: me.id });
  }
  await recalcScore(matchId);
  await syncRedSuspension(matchId, playerId);
  if (before?.playerId && before.playerId !== playerId) await syncRedSuspension(matchId, before.playerId);
  await audit(me.id, eventId ? "event.edit" : "event.add_admin", { matchId, eventId, type, side, playerId, minute });
  refresh();
  const after = await db.query.matches.findFirst({ where: eq(matches.id, matchId), columns: { homeScore: true, awayScore: true } });
  const score = after ? ` Score is now ${after.homeScore}–${after.awayScore}.` : "";
  return { ok: `${eventId ? "Saved" : "Added"}.${score}` };
}

export async function deleteEventAdmin(eventId: number) {
  const me = await requireAdmin();
  const e = await db.query.matchEvents.findFirst({ where: eq(matchEvents.id, eventId) });
  if (!e) return;
  await db.delete(matchEvents).where(eq(matchEvents.id, eventId));
  await recalcScore(e.matchId);
  if (e.type === "red") await syncRedSuspension(e.matchId, e.playerId);
  await audit(me.id, "event.delete", { eventId, matchId: e.matchId });
  refresh();
}

// =============================================================== official schedule

export async function importOfficialSchedule(): Promise<ActionResult> {
  const me = await requireAdmin();
  const r = await importWinter2026();
  await audit(me.id, "schedule.import_winter_2026", r);
  refresh();
  return { ok: r.teamsCreated || r.matchesCreated ? `Imported ${r.teamsCreated} teams and ${r.matchesCreated} matches.` : "Everything was already imported — nothing changed." };
}

/** Admin: give any account (admin, referee or captain) a new password, shown once and optionally emailed. */
export async function resetUserPassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = Number(fd.get("id"));
  const u = await db.query.users.findFirst({ where: eq(users.id, id) });
  if (!u) return { error: "Account not found." };
  const password = newPassword();
  await db.update(users).set({ passwordHash: await hashPassword(password), active: true }).where(eq(users.id, id));
  await audit(me.id, "user.passwordReset", { id, email: u.email });
  let sent = "";
  if (bool(fd, "email")) {
    if (!mailReady()) sent = "\nEmail isn't set up yet, so send it to them yourself.";
    else {
      const r = await sendMail(newPasswordMail(u.name, u.email, password)).then((x) => "ok" in x, () => false);
      sent = r ? `\nAlso emailed to ${u.email}.` : "\nThe email didn't send, so send it to them yourself.";
    }
  }
  revalidatePath("/admin/users");
  revalidatePath("/admin/teams");
  return { ok: `New password for ${u.email}:\n${password}\nCopy it now: it won't be shown again. Their old password no longer works.${sent}` };
}
