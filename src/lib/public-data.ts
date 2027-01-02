import "server-only";
import { and, count, eq, inArray, or } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { db } from "@/db";
import { imageUrlSql } from "@/db/image-column";
import { deductions, lineups, matchEvents, matches, players, teams, users } from "@/db/schema";
import * as q from "@/lib/queries";
import { loadSponsors } from "@/lib/sponsors";

/**
 * Data for the PUBLIC pages, kept in Next's data cache so visitors and search bots don't query (and wake) the database.
 *
 * Staying current: every action that changes league data calls revalidatePath("/", "layout"), which clears all of this
 * at once, so a goal, a card or a roster change shows on the next request. Any new write must do the same.
 * The time limit is only a safety net for changes made directly in the database.
 *
 * Staff, captain and referee pages and all server actions keep using lib/queries.ts, which always reads the database.
 * Anything based on the current time (live clock, "tonight", countdowns) is worked out in the pages, never stored here.
 */
const SAFETY_NET = 6 * 3600;

/** Never needed by a public page, so never copied into the cache. */
const PRIVATE = new Set([
  "waiverToken", "captainToken", "contactEmail", "contactPhone", "amountPaid", "notes",
  "email", "phone", "dateOfBirth", "statusNote", "refereeReport", "passwordHash",
]);

// The cache stores JSON; dates are marked so they come back as Date objects.
const pack = (v: unknown) =>
  JSON.stringify(v, function (this: Record<string, unknown>, k, val) {
    if (PRIVATE.has(k)) return null;
    return this[k] instanceof Date ? { $date: val } : val;
  });
const unpack = (s: string) => JSON.parse(s, (_k, v) => (v && typeof v === "object" && typeof v.$date === "string" ? new Date(v.$date) : v));

function shared<A extends unknown[], R>(name: string, load: (...args: A) => Promise<R>) {
  const stored = unstable_cache(async (...args: A) => pack((await load(...args)) ?? null), ["public", name, process.env.DATA_CACHE_VERSION ?? ""], { revalidate: SAFETY_NET });
  return async (...args: A): Promise<R> => unpack(await stored(...args)) as R;
}

export const getActiveSeason = cache(shared("season", () => q.getActiveSeason()));
export const getGroups = cache(shared("groups", (seasonId: number) => q.getGroups(seasonId)));
export const getTeams = cache(shared("teams", (seasonId: number) => q.getTeams(seasonId)));
export const getMatches = cache(shared("matches", (seasonId: number) => q.getMatches(seasonId)));
export const getStandings = cache(shared("standings", (seasonId: number) => q.getStandings(seasonId)));
export const getRace = cache(shared("race", (seasonId: number) => q.getRace(seasonId)));
export const getPlayerStats = cache(shared("stats", (seasonId: number) => q.getPlayerStats(seasonId)));
export const getRosters = shared("rosters", (teamIds: number[]) => q.getRosters(teamIds));
export const getMatchDetail = cache(shared("match", (id: number) => q.getMatchDetail(id)));
export const getLineups = shared("lineups", (matchId: number) => db.query.lineups.findMany({ where: eq(lineups.matchId, matchId) }));
export const getTeam = cache(shared("team", (id: number) => db.query.teams.findFirst({ ...q.teamCols, where: eq(teams.id, id), with: { group: true } })));
export const getTeamDeductions = shared("team-deductions", (teamId: number) => db.query.deductions.findMany({ where: eq(deductions.teamId, teamId) }));

/** Active referees. Only public fields: never email, phone or login details. */
export const getReferees = shared("referees", () =>
  db
    .select({ id: users.id, name: users.name, photo: imageUrlSql(users.photo) })
    .from(users)
    .where(and(eq(users.active, true), or(eq(users.role, "referee"), eq(users.canReferee, true)))),
);

export const getCards = shared("cards", (matchIds: number[]) =>
  db
    .select({ matchId: matchEvents.matchId, type: matchEvents.type })
    .from(matchEvents)
    .where(and(inArray(matchEvents.matchId, matchIds), inArray(matchEvents.type, ["yellow", "red"]))),
);

export const getSeasonCounts = shared("counts", async (seasonId: number) => {
  const teamIds = (await db.select({ id: teams.id }).from(teams).where(eq(teams.seasonId, seasonId))).map((t) => t.id);
  const [{ n: playerCount }] = teamIds.length ? await db.select({ n: count() }).from(players).where(inArray(players.teamId, teamIds)) : [{ n: 0 }];
  const [{ n: matchCount }] = await db.select({ n: count() }).from(matches).where(eq(matches.seasonId, seasonId));
  return { teamCount: teamIds.length, playerCount, matchCount };
});

const sponsorList = shared("sponsors", loadSponsors);
/** Never throws: a sponsor list must not take a page down (and a failed read is not cached). */
export const getSponsors = cache(async () => {
  try {
    return await sponsorList();
  } catch {
    return [];
  }
});
