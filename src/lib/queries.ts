import "server-only";
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { deductions, groups, matchEvents, matches, players, seasons, teams, type Match, type Team } from "@/db/schema";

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
  db.query.teams.findMany({ where: eq(teams.seasonId, seasonId), orderBy: asc(teams.name) }),
);

export type MatchWithTeams = Match & { homeTeam: Team | null; awayTeam: Team | null; groupName: string | null };

export const getMatches = cache(async (seasonId: number): Promise<MatchWithTeams[]> => {
  const rows = await db.query.matches.findMany({
    where: eq(matches.seasonId, seasonId),
    with: { homeTeam: true, awayTeam: true, group: true },
    orderBy: [asc(matches.kickoffAt), asc(matches.id)],
  });
  return rows.map(({ group, ...m }) => ({ ...m, groupName: group?.name ?? null }));
});

export const isLive = (m: Pick<Match, "status">) => m.status === "live" || m.status === "halftime";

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
  deducted: number;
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
    rows.set(t.id, { team: t, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, deducted: 0, points: 0, form: [] });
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
    if (r) r.deducted += d.points;
  }
  for (const r of rows.values()) {
    r.gd = r.gf - r.ga;
    r.points -= r.deducted;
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
      photo: players.photo,
      teamId: teams.id,
      teamName: teams.name,
      shortName: teams.shortName,
      primaryColor: teams.primaryColor,
      secondaryColor: teams.secondaryColor,
      logo: teams.logo,
      matchStage: matches.stage,
    })
    .from(matchEvents)
    .innerJoin(matches, eq(matches.id, matchEvents.matchId))
    .innerJoin(players, eq(players.id, matchEvents.playerId))
    .innerJoin(teams, eq(teams.id, players.teamId))
    .where(and(eq(matches.seasonId, seasonId), isNotNull(matchEvents.playerId)));

  const map = new Map<number, PlayerStat>();
  for (const r of rows) {
    if (r.matchStage === "friendly") continue;
    const s =
      map.get(r.playerId!) ??
      {
        playerId: r.playerId!,
        name: `${r.first} ${r.last}`,
        photo: r.photo,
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
      homeTeam: true,
      awayTeam: true,
      group: true,
      referee: { columns: { id: true, name: true } },
      events: { with: { player: true }, orderBy: [asc(matchEvents.minute), asc(matchEvents.id)] },
    },
  });
  return m ?? null;
}

export async function getRosters(teamIds: number[]) {
  if (!teamIds.length) return [];
  return db.query.players.findMany({
    where: inArray(players.teamId, teamIds),
    with: { waiver: { columns: { id: true, signedAt: true } } },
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
