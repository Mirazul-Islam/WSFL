import "server-only";
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { imageUrlSql } from "@/db/image-column";
import { deductions, groups, matchEvents, matches, players, seasons, teams, users, waivers, type Match, type Team } from "@/db/schema";
import { matchdayKey } from "@/lib/time";

// Image columns are read as short URLs computed by Postgres, so the images themselves stay in the database.
export const teamCols = { columns: { logo: false as const }, extras: { logo: imageUrlSql(teams.logo).as("logo") } };
const playerCols = { columns: { photo: false as const }, extras: { photo: imageUrlSql(players.photo).as("photo") } };

export const getActiveSeason = cache(async () => {
  return (
    (await db.query.seasons.findFirst({ where: eq(seasons.isActive, true), orderBy: desc(seasons.id) })) ??
    (await db.query.seasons.findFirst({ orderBy: desc(seasons.id) })) ??
    null
  );
});

export const getGroups = cache(async (seasonId: number) =>
  db.query.groups.findMany({ where: eq(groups.seasonId, seasonId), orderBy: [asc(groups.sortOrder), asc(groups.name)] }),
);

export const getTeams = cache(async (seasonId: number) =>
  db.query.teams.findMany({ ...teamCols, where: eq(teams.seasonId, seasonId), orderBy: asc(teams.name) }),
);

export type MatchWithTeams = Match & { homeTeam: Team | null; awayTeam: Team | null; groupName: string | null };

export const getMatches = cache(async (seasonId: number): Promise<MatchWithTeams[]> => {
  const rows = await db.query.matches.findMany({
    where: eq(matches.seasonId, seasonId),
    with: { homeTeam: teamCols, awayTeam: teamCols, group: true },
    orderBy: [asc(matches.kickoffAt), asc(matches.id)],
  });
  return rows.map(({ group, ...m }) => ({ ...m, groupName: group?.name ?? null }));
});

export const isLive = (m: Pick<Match, "status">) => m.status === "live" || m.status === "halftime";

/** A game is about to start (30 min before kick-off, or running late): keep pages polling so kick-off shows up without a reload. */
export const isDue = (m: Pick<Match, "status" | "kickoffAt">, now = Date.now()) =>
  m.status === "scheduled" && !!m.kickoffAt && now >= m.kickoffAt.getTime() - 30 * 60e3 && now <= m.kickoffAt.getTime() + 3 * 3600e3;

// ------------------------------------------------------------------ standings

export type Form = "W" | "D" | "L";
export type StandingRow = {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  /** Points taken away by the league (positive number). */
  deducted: number;
  /** Extra points awarded by the league. */
  bonus: number;
  points: number;
  form: Form[];
};

export type PointsRules = { crossoverWin: number; crossoverDraw: number };

/**
 * Group tables. Group matches: 3 / 1 / 0. Crossover matches (vs the other group) count toward each
 * team's own group table with the season's crossover points (default 1 for a win, 0 for a draw).
 */
export function computeStandings(
  teamList: Team[],
  matchList: Match[],
  deductionList: { teamId: number; points: number }[],
  rules: PointsRules = { crossoverWin: 1, crossoverDraw: 0 },
) {
  const rows = new Map<number, StandingRow>();
  for (const t of teamList) {
    rows.set(t.id, { team: t, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, deducted: 0, bonus: 0, points: 0, form: [] });
  }
  const finished = matchList
    .filter((m) => (m.stage === "group" || m.stage === "crossover") && m.status === "finished" && m.homeTeamId && m.awayTeamId)
    .sort((a, b) => (a.kickoffAt?.getTime() ?? 0) - (b.kickoffAt?.getTime() ?? 0));
  for (const m of finished) {
    const winPts = m.stage === "crossover" ? rules.crossoverWin : 3;
    const drawPts = m.stage === "crossover" ? rules.crossoverDraw : 1;
    const sides = [
      { r: rows.get(m.homeTeamId!), gf: m.homeScore, ga: m.awayScore },
      { r: rows.get(m.awayTeamId!), gf: m.awayScore, ga: m.homeScore },
    ];
    for (const { r, gf, ga } of sides) {
      if (!r) continue; // opponent is in the other group's table
      if (m.forfeitBy === "both") {
        // Neither team showed up: a loss for both, no points.
        r.played++;
        r.lost++;
        r.form.push("L");
        continue;
      }
      r.played++;
      r.gf += gf;
      r.ga += ga;
      if (gf > ga) { r.won++; r.points += winPts; r.form.push("W"); }
      else if (gf < ga) { r.lost++; r.form.push("L"); }
      else { r.drawn++; r.points += drawPts; r.form.push("D"); }
    }
  }
  for (const d of deductionList) {
    const r = rows.get(d.teamId);
    // Adjustments are stored as points taken away; a negative number is extra points awarded.
    if (r && d.points > 0) r.deducted += d.points;
    else if (r && d.points < 0) r.bonus += -d.points;
  }
  for (const r of rows.values()) {
    r.gd = r.gf - r.ga;
    r.points += r.bonus - r.deducted;
    r.form = r.form.slice(-5);
  }
  return [...rows.values()].sort(
    (x, y) => y.points - x.points || y.gd - x.gd || y.gf - x.gf || y.won - x.won || x.team.name.localeCompare(y.team.name),
  );
}

export const getStandings = cache(async (seasonId: number) => {
  const [season, groupList, teamList, matchList, dedList] = await Promise.all([
    db.query.seasons.findFirst({ where: eq(seasons.id, seasonId) }),
    getGroups(seasonId),
    getTeams(seasonId),
    getMatches(seasonId),
    db.select({ teamId: deductions.teamId, points: deductions.points }).from(deductions).where(eq(deductions.seasonId, seasonId)),
  ]);
  const rules = { crossoverWin: season?.crossoverWinPoints ?? 1, crossoverDraw: season?.crossoverDrawPoints ?? 0 };
  const tables = groupList.map((g) => ({
    group: g,
    rows: computeStandings(teamList.filter((t) => t.groupId === g.id), matchList, dedList, rules),
  }));
  const ungrouped = teamList.filter((t) => !t.groupId);
  if (ungrouped.length && (tables.length === 0 || ungrouped.length === teamList.length)) {
    tables.push({ group: { id: 0, seasonId, name: "League", sortOrder: 99 }, rows: computeStandings(ungrouped, matchList, dedList, rules) });
  }
  return tables;
});

// ------------------------------------------------------------------ the race (live table page)

export type RaceRow = StandingRow & {
  pos: number;
  /** Position to animate from: before the latest matchday, or the official table while games are live. */
  prevPos: number;
  live: { matchId: number; score: string; opponent: string } | null;
  /** Mathematically through (Q) or out (E), counting every remaining group and crossover game. */
  tag: "Q" | "E" | null;
  remaining: number;
};

const tableStage = (m: Pick<Match, "stage">) => m.stage === "group" || m.stage === "crossover";

export const getRace = cache(async (seasonId: number) => {
  const [season, groupList, teamList, matchList, dedList] = await Promise.all([
    db.query.seasons.findFirst({ where: eq(seasons.id, seasonId) }),
    getGroups(seasonId),
    getTeams(seasonId),
    getMatches(seasonId),
    db.select({ teamId: deductions.teamId, points: deductions.points }).from(deductions).where(eq(deductions.seasonId, seasonId)),
  ]);
  const rules = { crossoverWin: season?.crossoverWinPoints ?? 1, crossoverDraw: season?.crossoverDrawPoints ?? 0 };
  const qualifiers = season?.qualifiersPerGroup ?? 2;
  const liveMatches = matchList.filter((m) => tableStage(m) && isLive(m) && m.homeTeamId && m.awayTeamId);
  const asItStands = matchList.map((m) => (liveMatches.includes(m) ? { ...m, status: "finished" as const } : m));

  // Baseline for the movement arrows / opening animation.
  const results = matchList.filter((m) => tableStage(m) && m.status === "finished" && m.kickoffAt);
  const lastDay = results.map((m) => matchdayKey(m.kickoffAt!)).sort().at(-1);
  const baseline = liveMatches.length
    ? matchList
    : matchList.filter((m) => !(lastDay && m.status === "finished" && m.kickoffAt && matchdayKey(m.kickoffAt) === lastDay));

  const sets: { id: number; name: string; teams: Team[] }[] = groupList.map((g) => ({ id: g.id, name: g.name, teams: teamList.filter((t) => t.groupId === g.id) }));
  const ungrouped = teamList.filter((t) => !t.groupId);
  if (ungrouped.length && (sets.length === 0 || ungrouped.length === teamList.length)) sets.push({ id: 0, name: "League", teams: ungrouped });

  const tables = sets.map((g) => {
    const now = computeStandings(g.teams, asItStands, dedList, rules);
    const official = computeStandings(g.teams, matchList, dedList, rules);
    const before = computeStandings(g.teams, baseline, dedList, rules);
    const pending = matchList.filter((m) => tableStage(m) && !["finished", "cancelled"].includes(m.status));
    const maxPts = new Map(
      official.map((r) => [
        r.team.id,
        r.points + pending.filter((m) => m.homeTeamId === r.team.id || m.awayTeamId === r.team.id).reduce((n, m) => n + (m.stage === "crossover" ? rules.crossoverWin : 3), 0),
      ]),
    );
    const rows: RaceRow[] = now.map((r, i) => {
      const lm = liveMatches.find((m) => m.homeTeamId === r.team.id || m.awayTeamId === r.team.id);
      const home = lm?.homeTeamId === r.team.id;
      const opp = lm ? (home ? lm.awayTeam : lm.homeTeam) : null;
      const off = official.find((o) => o.team.id === r.team.id)!;
      const others = official.filter((o) => o.team.id !== r.team.id);
      // Through: fewer than `qualifiers` rivals can still reach our points. Out: `qualifiers` rivals already beat our ceiling.
      const through = g.id !== 0 && others.filter((o) => maxPts.get(o.team.id)! >= off.points).length < qualifiers;
      const out = g.id !== 0 && others.filter((o) => o.points > maxPts.get(r.team.id)!).length >= qualifiers;
      return {
        ...r,
        pos: i,
        prevPos: Math.max(0, before.findIndex((b) => b.team.id === r.team.id)),
        live: lm ? { matchId: lm.id, score: home ? `${lm.homeScore}–${lm.awayScore}` : `${lm.awayScore}–${lm.homeScore}`, opponent: opp?.shortName ?? "TBD" } : null,
        tag: through ? "Q" : out ? "E" : null,
        remaining: pending.filter((m) => m.homeTeamId === r.team.id || m.awayTeamId === r.team.id).length,
      };
    });
    return { group: g, rows };
  });

  const tableMatches = matchList.filter(tableStage);
  return {
    tables,
    qualifiers,
    live: liveMatches.length > 0,
    played: tableMatches.filter((m) => m.status === "finished").length,
    total: tableMatches.filter((m) => m.status !== "cancelled").length,
    lastDay: liveMatches.length ? null : lastDay ?? null,
    semis: matchList.filter((m) => m.stage === "semi"),
    final: matchList.find((m) => m.stage === "final"),
  };
});

// ------------------------------------------------------------------ stats

export type PlayerStat = {
  playerId: number;
  name: string;
  photo: string | null;
  team: Pick<Team, "id" | "name" | "shortName" | "primaryColor" | "secondaryColor" | "logo">;
  goals: number;
  yellows: number;
  reds: number;
};

export const getPlayerStats = cache(async (seasonId: number) => {
  const rows = await db
    .select({
      type: matchEvents.type,
      playerId: matchEvents.playerId,
      first: players.firstName,
      last: players.lastName,
      photo: imageUrlSql(players.photo),
      mediaConsent: waivers.mediaConsent,
      teamId: teams.id,
      teamName: teams.name,
      shortName: teams.shortName,
      primaryColor: teams.primaryColor,
      secondaryColor: teams.secondaryColor,
      logo: imageUrlSql(teams.logo),
      matchStage: matches.stage,
    })
    .from(matchEvents)
    .innerJoin(matches, eq(matches.id, matchEvents.matchId))
    .innerJoin(players, eq(players.id, matchEvents.playerId))
    .innerJoin(teams, eq(teams.id, players.teamId))
    .leftJoin(waivers, eq(waivers.playerId, players.id))
    .where(and(eq(matches.seasonId, seasonId), isNotNull(matchEvents.playerId)));

  const map = new Map<number, PlayerStat>();
  for (const r of rows) {
    if (r.matchStage === "friendly") continue;
    const s =
      map.get(r.playerId!) ??
      {
        playerId: r.playerId!,
        name: `${r.first} ${r.last}`,
        // Public pages only show a photo when the player's waiver allows media use.
        photo: r.mediaConsent ? r.photo : null,
        team: { id: r.teamId, name: r.teamName, shortName: r.shortName, primaryColor: r.primaryColor, secondaryColor: r.secondaryColor, logo: r.logo },
        goals: 0, yellows: 0, reds: 0,
      };
    if (r.type === "goal" || r.type === "penalty_goal") s.goals++;
    if (r.type === "yellow") s.yellows++;
    if (r.type === "red") s.reds++;
    map.set(r.playerId!, s);
  }
  const all = [...map.values()];
  return {
    scorers: all.filter((s) => s.goals > 0).sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name)),
    discipline: all.filter((s) => s.yellows + s.reds > 0).sort((a, b) => b.reds - a.reds || b.yellows - a.yellows),
  };
});

export async function getMatchDetail(id: number) {
  const m = await db.query.matches.findFirst({
    where: eq(matches.id, id),
    with: {
      homeTeam: teamCols,
      awayTeam: teamCols,
      group: true,
      referee: { columns: { id: true, name: true }, extras: { photo: imageUrlSql(users.photo).as("photo") } },
      events: { with: { player: playerCols }, orderBy: [asc(matchEvents.minute), asc(matchEvents.id)] },
    },
  });
  return m ?? null;
}

export async function getRosters(teamIds: number[]) {
  if (!teamIds.length) return [];
  return db.query.players.findMany({
    ...playerCols,
    where: inArray(players.teamId, teamIds),
    with: { waiver: { columns: { id: true, signedAt: true, mediaConsent: true, isMinor: true, version: true } } },
    orderBy: [asc(players.jerseyNumber), asc(players.lastName)],
  });
}

/** Recalculate a match score from its events (forfeits are a fixed 3–0). */
export async function recalcScore(matchId: number) {
  const m = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!m) return;
  let home = 0, away = 0;
  if (m.forfeitBy === "home") away = 3;
  else if (m.forfeitBy === "away") home = 3;
  else if (m.forfeitBy === "both") { /* neither team showed up: 0–0, no points */ }
  else {
    const evs = await db.query.matchEvents.findMany({ where: eq(matchEvents.matchId, matchId) });
    for (const e of evs) {
      if (e.type !== "goal" && e.type !== "penalty_goal" && e.type !== "own_goal") continue;
      if (e.teamId === m.homeTeamId) home++;
      else if (e.teamId === m.awayTeamId) away++;
    }
  }
  await db.update(matches).set({ homeScore: home, awayScore: away, updatedAt: new Date() }).where(eq(matches.id, matchId));
}
