"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { matchEvents, players, teams, waivers } from "@/db/schema";
import { audit } from "@/lib/auth";
import { LEAGUE } from "@/lib/league";
import { optInt, optStr, str, token as newToken, type ActionResult } from "@/lib/utils";

const POSITIONS = ["GK", "DEF", "MID", "FWD"];
const cap = (s: string) => s.replace(/\s+/g, " ").trim().replace(/(^|[\s'-])\p{Ll}/gu, (m) => m.toUpperCase());

async function teamFor(token: string) {
  if (!token || token.length < 16) return null;
  return db.query.teams.findFirst({ where: eq(teams.captainToken, token) });
}

function readPlayer(fd: FormData) {
  const number = optInt(fd, "number");
  const position = optStr(fd, "position");
  const phone = optStr(fd, "phone");
  return {
    firstName: cap(str(fd, "firstName")),
    lastName: cap(str(fd, "lastName")),
    jerseyNumber: number,
    position: position && POSITIONS.includes(position) ? position : null,
    phone: phone && phone.replace(/\D/g, "").length >= 10 ? phone : phone ? "invalid" : null,
  };
}

async function numberTaken(teamId: number, n: number | null, exceptId?: number) {
  if (n == null) return false;
  const [r] = await db
    .select({ n: count() })
    .from(players)
    .where(and(eq(players.teamId, teamId), eq(players.jerseyNumber, n), exceptId ? ne(players.id, exceptId) : undefined));
  return r.n > 0;
}

export async function captainAddPlayer(token: string, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid. Ask the league for a new one." };
  const p = readPlayer(fd);
  if (!p.firstName || !p.lastName) return { error: "Enter the player's first and last name." };
  if (p.jerseyNumber != null && (p.jerseyNumber < 0 || p.jerseyNumber > 99)) return { error: "Shirt numbers go from 0 to 99." };
  if (p.phone === "invalid") return { error: "Enter the full mobile number with area code, or leave it blank." };

  const roster = await db.query.players.findMany({ where: eq(players.teamId, team.id) });
  if (roster.length >= LEAGUE.roster.max) return { error: `Rosters are capped at ${LEAGUE.roster.max} players. Remove someone first or contact the league.` };
  const full = `${p.firstName} ${p.lastName}`.toLowerCase();
  if (roster.some((r) => `${r.firstName} ${r.lastName}`.toLowerCase() === full)) return { error: `${p.firstName} ${p.lastName} is already on your roster.` };
  if (await numberTaken(team.id, p.jerseyNumber)) return { error: `Number ${p.jerseyNumber} is already taken on your team.` };

  const isCaptain = fd.get("isCaptain") === "on";
  if (isCaptain) await db.update(players).set({ isCaptain: false }).where(eq(players.teamId, team.id));
  await db.insert(players).values({ ...p, phone: p.phone, teamId: team.id, isCaptain, waiverToken: newToken() });
  await audit(null, "captain.player_added", { teamId: team.id, team: team.name, player: `${p.firstName} ${p.lastName}` });
  revalidatePath("/", "layout");
  return { ok: `${p.firstName} added. Now send them their waiver link.` };
}

export async function captainUpdatePlayer(token: string, playerId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid." };
  const player = await db.query.players.findFirst({ where: and(eq(players.id, playerId), eq(players.teamId, team.id)), with: { waiver: { columns: { id: true } } } });
  if (!player) return { error: "Player not found." };
  const p = readPlayer(fd);
  if (p.jerseyNumber != null && (p.jerseyNumber < 0 || p.jerseyNumber > 99)) return { error: "Shirt numbers go from 0 to 99." };
  if (p.phone === "invalid") return { error: "Enter the full mobile number with area code, or leave it blank." };
  if (await numberTaken(team.id, p.jerseyNumber, player.id)) return { error: `Number ${p.jerseyNumber} is already taken on your team.` };

  // Once signed, the name is the one on the waiver: only the league can change it.
  const names = player.waiver ? {} : p.firstName && p.lastName ? { firstName: p.firstName, lastName: p.lastName } : null;
  if (!names) return { error: "Enter the player's first and last name." };
  await db
    .update(players)
    .set({ ...names, jerseyNumber: p.jerseyNumber, position: p.position, phone: p.phone ?? player.phone })
    .where(eq(players.id, player.id));
  await audit(null, "captain.player_updated", { teamId: team.id, playerId });
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function captainRemovePlayer(token: string, playerId: number): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid." };
  const player = await db.query.players.findFirst({ where: and(eq(players.id, playerId), eq(players.teamId, team.id)) });
  if (!player) return { error: "Player not found." };
  const [signed] = await db.select({ n: count() }).from(waivers).where(eq(waivers.playerId, playerId));
  const [played] = await db.select({ n: count() }).from(matchEvents).where(eq(matchEvents.playerId, playerId));
  if (signed.n || played.n) return { error: "This player has signed or has match stats, so only the league can remove them. Message the league." };
  await db.delete(players).where(eq(players.id, playerId));
  await audit(null, "captain.player_removed", { teamId: team.id, player: `${player.firstName} ${player.lastName}` });
  revalidatePath("/", "layout");
  return { ok: "Removed." };
}
