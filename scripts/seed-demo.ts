/**
 * Fills the database with DEMO data (fictional teams, players, results) so the site can be previewed.
 *   npm run db:seed-demo            # refuses if teams already exist
 *   npm run db:seed-demo -- --force # wipes league data first (keeps nothing!)
 * Never run --force against the production database once the real season has started.
 */
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import * as schema from "../src/db/schema";

const { seasons, groups, teams, players, matches, matchEvents, users, waivers, deductions } = schema;
const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;
const force = process.argv.includes("--force");

const TEAMS = [
  ["Harbour City FC", "HCF", "#1D4ED8", "#FFFFFF"],
  ["North End Rovers", "NER", "#DC2626", "#111111"],
  ["Dartmouth Dynamos", "DYN", "#16A34A", "#FFFFFF"],
  ["Citadel United", "CIT", "#7C3AED", "#F5F5F5"],
  ["Spring Garden FC", "SGF", "#F97316", "#111111"],
  ["Bedford Blaze", "BLZ", "#EAB308", "#111111"],
  ["Clayton Park FC", "CPK", "#0EA5E9", "#0B0B0E"],
  ["Fairview Falcons", "FAL", "#E11D48", "#FFFFFF"],
] as const;

const FIRST = ["Jamal", "Omar", "Liam", "Noah", "Yusuf", "Ethan", "Ali", "Mason", "Karim", "Lucas", "Ibrahim", "Owen", "Samir", "Jayden", "Hassan", "Ryan", "Daniel", "Adam", "Tariq", "Caleb", "Bilal", "Nathan", "Zain", "Isaac"];
const LAST = ["Ahmed", "Hassan", "MacDonald", "Campbell", "Osei", "Fraser", "Ibrahim", "MacLeod", "Rahman", "Murphy", "Diallo", "Chisholm", "Mensah", "Doucet", "Farah", "LeBlanc", "Nguyen", "Kamara", "Boudreau", "Yilmaz"];
const pick = <T,>(a: readonly T[], i: number) => a[i % a.length];
const tok = () => Buffer.from(crypto.getRandomValues(new Uint8Array(18))).toString("base64url");

// Halifax is UTC-4 in December
const at = (date: string, hour: number) => new Date(`${date}T${String(hour % 24).padStart(2, "0")}:00:00-04:00`);
const addDays = (d: string, n: number) => {
  const x = new Date(`${d}T12:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

async function getDb() {
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    return { db: drizzle(neon(url), { schema }), close: async () => {} };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const client = new PGlite(process.env.PGLITE_DIR || "./.data/pglite");
  return { db: drizzle(client, { schema }), close: () => client.close() };
}

async function main() {
  const { db, close } = await getDb();
  const existing = await db.select({ id: teams.id }).from(teams).limit(1);
  if (existing.length && !force) {
    console.log("Teams already exist — refusing to seed. Use --force to wipe league data first.");
    return close();
  }
  if (force) {
    await db.execute(sql`TRUNCATE match_events, deductions, waivers, players, matches, teams, groups, seasons, audit_log RESTART IDENTITY CASCADE`);
  }

  // Staff
  const hash = await bcrypt.hash("wisesfl2026", 10);
  const staff = [
    { name: "League Admin", email: "admin@wisesfl.test", role: "admin" as const },
    { name: "Sam Referee", email: "ref@wisesfl.test", role: "referee" as const },
    { name: "Alex Whistle", email: "ref2@wisesfl.test", role: "referee" as const },
  ];
  for (const s of staff) {
    await db.insert(users).values({ ...s, passwordHash: hash }).onConflictDoNothing();
  }
  const allUsers = await db.select().from(users);
  const refs = allUsers.filter((u) => u.role === "referee");

  // Season: started 3 weeks ago so the demo has results, live game and fixtures.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Halifax" });
  const start = addDays(today, -21);
  const [season] = await db
    .insert(seasons)
    .values({ name: "13th Annual Tournament", label: "Winter 2026", startsOn: start, paymentDeadline: addDays(start, -6), isActive: true })
    .returning();
  const [gA, gB] = await db.insert(groups).values([{ seasonId: season.id, name: "A", sortOrder: 0 }, { seasonId: season.id, name: "B", sortOrder: 1 }]).returning();

  const teamRows = await db
    .insert(teams)
    .values(TEAMS.map(([name, short, c1, c2], i) => ({ seasonId: season.id, groupId: i < 4 ? gA.id : gB.id, name, shortName: short, primaryColor: c1, secondaryColor: c2, amountPaid: i % 3 ? 800 : 400, waiverToken: tok(), captainToken: tok() })))
    .returning();

  const playerRows: (typeof players.$inferSelect)[] = [];
  let k = 0;
  for (const t of teamRows) {
    const rows = Array.from({ length: 11 }, (_, i) => {
      k++;
      return {
        teamId: t.id, firstName: pick(FIRST, k * 7 + i), lastName: pick(LAST, k * 3 + i * 5), jerseyNumber: i === 0 ? 1 : i + 2,
        position: i === 0 ? "GK" : i < 4 ? "DEF" : i < 8 ? "MID" : "FWD", isCaptain: i === 5, dateOfBirth: `19${90 + (k % 9)}-0${1 + (k % 9)}-1${k % 9}`, waiverToken: tok(),
      };
    });
    const inserted = await db.insert(players).values(rows).returning();
    playerRows.push(...inserted);
    await db.update(teams).set({ captainName: `${inserted[5].firstName} ${inserted[5].lastName}` }).where(sql`id = ${t.id}`);
  }

  // Some signed waivers (tiny placeholder signature)
  const sig = "data:image/png;base64," + "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=".padEnd(1600, "A");
  for (const p of playerRows.filter((_, i) => i % 5 !== 0)) {
    await db.insert(waivers).values({ playerId: p.id, version: "2026.1", fullName: `${p.firstName} ${p.lastName}`, dateOfBirth: p.dateOfBirth!, emergencyName: "Demo Contact", emergencyPhone: "902-555-0100", signature: sig });
  }

  // Round-robin per group, three match nights a week apart (Tuesdays-ish)
  const rr = (ids: number[]) => [[ids[0], ids[3], ids[1], ids[2]], [ids[0], ids[2], ids[3], ids[1]], [ids[0], ids[1], ids[2], ids[3]]];
  const A = teamRows.slice(0, 4).map((t) => t.id), B = teamRows.slice(4).map((t) => t.id);
  const nights = [start, addDays(start, 7), addDays(start, 14), today, addDays(today, 7), addDays(today, 14)];
  const fixtures: (typeof matches.$inferInsert)[] = [];
  // rounds 1-2 played, round 3 split between "tonight" and next week
  const roundsA = rr(A), roundsB = rr(B);
  for (let r = 0; r < 3; r++) {
    const night = nights[r < 2 ? r + 1 : 3];
    const pairs: [number, number, number][] = [
      [roundsA[r][0], roundsA[r][1], gA.id], [roundsA[r][2], roundsA[r][3], gA.id],
      [roundsB[r][0], roundsB[r][1], gB.id], [roundsB[r][2], roundsB[r][3], gB.id],
    ];
    pairs.forEach(([h, a, g], i) => fixtures.push({ seasonId: season.id, stage: "group", groupId: g, round: r + 1, homeTeamId: h, awayTeamId: a, kickoffAt: at(night, 20 + i), field: i % 2 ? "Field 3" : "Field 4", refereeId: refs[i % refs.length]?.id }));
  }
  const inserted = await db.insert(matches).values(fixtures).returning();
  await db.insert(matches).values([
    { seasonId: season.id, stage: "semi", round: 1, homeLabel: "1st Group A", awayLabel: "2nd Group B", kickoffAt: at(nights[4], 21), field: "Field 4", refereeId: refs[0]?.id },
    { seasonId: season.id, stage: "semi", round: 2, homeLabel: "1st Group B", awayLabel: "2nd Group A", kickoffAt: at(nights[4], 22), field: "Field 4", refereeId: refs[1]?.id },
    { seasonId: season.id, stage: "final", homeLabel: "Winner SF1", awayLabel: "Winner SF2", kickoffAt: at(nights[5], 21), field: "Field 4", halfLength: 30 },
  ]);

  // Results for the first 8 matches; match 9 live; rest upcoming
  const scores = [[3, 1], [2, 2], [4, 0], [1, 2], [0, 1], [3, 3], [2, 0], [5, 2]];
  let seed = 7;
  const rnd = (n: number) => ((seed = (seed * 9301 + 49297) % 233280), Math.floor((seed / 233280) * n));
  for (const [i, m] of inserted.entries()) {
    if (i < 8) {
      const [hs, as] = scores[i];
      const evs: (typeof matchEvents.$inferInsert)[] = [];
      for (const [teamId, n] of [[m.homeTeamId!, hs], [m.awayTeamId!, as]] as const) {
        const squad = playerRows.filter((p) => p.teamId === teamId && p.position !== "GK");
        for (let g = 0; g < n; g++) evs.push({ matchId: m.id, teamId, playerId: squad[(rnd(squad.length) + (squad.length - 3)) % squad.length].id, type: "goal", minute: 2 + rnd(48) });
        if (rnd(3) === 0) evs.push({ matchId: m.id, teamId, playerId: squad[rnd(squad.length)].id, type: "yellow", minute: 5 + rnd(44) });
      }
      if (evs.length) await db.insert(matchEvents).values(evs);
      const started = m.kickoffAt!;
      await db.update(matches).set({ status: "finished", homeScore: hs, awayScore: as, firstHalfStartedAt: started, secondHalfStartedAt: new Date(started.getTime() + 30 * 60e3), endedAt: new Date(started.getTime() + 57 * 60e3) }).where(sql`id = ${m.id}`);
    } else if (i === 8) {
      const now = Date.now();
      const squad = playerRows.filter((p) => p.teamId === m.homeTeamId && p.position === "FWD");
      await db.insert(matchEvents).values({ matchId: m.id, teamId: m.homeTeamId!, playerId: squad[0].id, type: "goal", minute: 12 });
      await db.update(matches).set({ status: "live", homeScore: 1, awayScore: 0, kickoffAt: new Date(now - 47 * 60e3), firstHalfStartedAt: new Date(now - 47 * 60e3), secondHalfStartedAt: new Date(now - 14 * 60e3) }).where(sql`id = ${m.id}`);
    }
  }
  await db.insert(deductions).values({ seasonId: season.id, teamId: teamRows[6].id, points: 3, reason: "Arrived 10 minutes late" });

  console.log("✓ Demo data created.\n  Admin:   admin@wisesfl.test / wisesfl2026\n  Referee: ref@wisesfl.test / wisesfl2026");
  await close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
