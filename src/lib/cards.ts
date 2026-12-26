import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { matchEvents, players } from "@/db/schema";

/** Note on the red card the system adds after a second yellow. Used to find it again when a yellow is taken back. */
export const SECOND_YELLOW = "Second yellow";

/** A red card from this match suspends the player; removing it lifts that suspension (if no other red in the match remains). */
export async function syncRedSuspension(matchId: number, playerId: number | null | undefined) {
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

/** After a yellow is removed or changed: a "second yellow" red can't stand on fewer than two yellows, so it goes too. */
export async function dropOrphanSecondYellowRed(matchId: number, playerId: number | null | undefined) {
  if (!playerId) return;
  const mine = await db.query.matchEvents.findMany({ where: and(eq(matchEvents.matchId, matchId), eq(matchEvents.playerId, playerId)) });
  if (mine.filter((e) => e.type === "yellow").length >= 2) return;
  for (const red of mine.filter((e) => e.type === "red" && e.note === SECOND_YELLOW)) await db.delete(matchEvents).where(eq(matchEvents.id, red.id));
}
