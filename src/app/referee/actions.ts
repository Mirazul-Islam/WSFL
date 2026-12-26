"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { matchEvents, matches, players, users, type EventType, type Match, type User } from "@/db/schema";
import { audit, requireReferee } from "@/lib/auth";
import { SECOND_YELLOW, dropOrphanSecondYellowRed, syncRedSuspension } from "@/lib/cards";
import { recalcScore } from "@/lib/queries";
import { validImage } from "@/lib/images";
import type { ActionResult } from "@/lib/utils";

type R = { error?: string; ok?: string; /** Event ids created by the action, for one-tap undo. */ undo?: number[] };

function canOfficiate(u: User, m: Match) {
  return u.role === "admin" || m.refereeId === u.id;
}

async function load(matchId: number) {
  const me = await requireReferee();
  const m = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!m) return { me, m: null, error: "Match not found." };
  if (!canOfficiate(me, m)) return { me, m, error: "You're not the referee for this match. Ask an admin to assign you, or claim it if unassigned." };
  return { me, m, error: null };
}

const refresh = (_matchId: number) => revalidatePath("/", "layout");

export async function claimMatch(matchId: number): Promise<R> {
  const me = await requireReferee();
  const m = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!m) return { error: "Match not found." };
  if (m.refereeId && m.refereeId !== me.id && me.role !== "admin") return { error: "Another referee is assigned." };
  await db.update(matches).set({ refereeId: me.id, updatedAt: new Date() }).where(eq(matches.id, matchId));
  await audit(me.id, "match.claim", { matchId });
  refresh(matchId);
  return { ok: "You're now the referee for this match." };
}

export type Control = "start1" | "pause" | "resume" | "halftime" | "start2" | "fulltime" | "reopen" | "reset";

export async function matchControl(matchId: number, action: Control): Promise<R> {
  const { me, m, error } = await load(matchId);
  if (error || !m) return { error: error ?? "Not found" };
  const now = new Date();
  const patch: Partial<Match> = { updatedAt: now };
  switch (action) {
    case "start1":
      if (!m.homeTeamId || !m.awayTeamId) return { error: "Both teams must be set before kick-off." };
      Object.assign(patch, { status: "live", firstHalfStartedAt: now, secondHalfStartedAt: null, endedAt: null, pausedAt: null });
      break;
    case "pause":
      if (m.status !== "live") return { error: "The clock only stops while a half is being played." };
      if (m.pausedAt) return {};
      Object.assign(patch, { pausedAt: now });
      break;
    case "resume": {
      if (!m.pausedAt) return {};
      // Move the current half's start forward by the stoppage so the clock carries on where it stopped.
      const stopped = now.getTime() - m.pausedAt.getTime();
      if (m.secondHalfStartedAt) patch.secondHalfStartedAt = new Date(m.secondHalfStartedAt.getTime() + stopped);
      else if (m.firstHalfStartedAt) patch.firstHalfStartedAt = new Date(m.firstHalfStartedAt.getTime() + stopped);
      patch.pausedAt = null;
      break;
    }
    case "halftime":
      Object.assign(patch, { status: "halftime", pausedAt: null });
      break;
    case "start2":
      Object.assign(patch, { status: "live", secondHalfStartedAt: now, pausedAt: null });
      break;
    case "fulltime":
      Object.assign(patch, { status: "finished", endedAt: now, pausedAt: null });
      break;
    case "reopen":
      Object.assign(patch, { status: "live", endedAt: null, pausedAt: now });
      break;
    case "reset":
      if (me.role !== "admin") return { error: "Only admins can reset a match." };
      await db.delete(matchEvents).where(eq(matchEvents.matchId, matchId));
      Object.assign(patch, { status: "scheduled", firstHalfStartedAt: null, secondHalfStartedAt: null, endedAt: null, pausedAt: null, homeScore: 0, awayScore: 0, homePens: null, awayPens: null, forfeitBy: null });
      break;
  }
  await db.update(matches).set(patch).where(eq(matches.id, matchId));
  await audit(me.id, `match.${action}`, { matchId });
  refresh(matchId);
  return {};
}

export async function addMatchEvent(
  matchId: number,
  input: { type: EventType; side: "home" | "away"; playerId: number | null; minute: number | null; note?: string; /** Yellows the referee saw on this player when confirming the card. */ seenYellows?: number },
): Promise<R> {
  const { me, m, error } = await load(matchId);
  if (error || !m) return { error: error ?? "Not found" };
  if (m.status === "scheduled") return { error: "Kick off the match first." };
  const sideTeam = input.side === "home" ? m.homeTeamId : m.awayTeamId;
  const otherTeam = input.side === "home" ? m.awayTeamId : m.homeTeamId;
  if (!sideTeam || !otherTeam) return { error: "Teams not set." };

  if (input.playerId) {
    const p = await db.query.players.findFirst({ where: eq(players.id, input.playerId) });
    if (!p || p.teamId !== sideTeam) return { error: "That player isn't on this team." };
  }
  const isCard = input.type === "yellow" || input.type === "red";
  if (isCard && input.playerId) {
    // A repeat of a card that already went through (slow signal, second phone) must not become a second yellow and a red.
    const cards = await db.query.matchEvents.findMany({ where: and(eq(matchEvents.matchId, matchId), eq(matchEvents.playerId, input.playerId)) });
    if (cards.some((c) => c.type === "red")) return { error: "That player has already been sent off in this match. Nothing was added." };
    const yellows = cards.filter((c) => c.type === "yellow").length;
    if (input.type === "yellow" && yellows !== (input.seenYellows ?? 0))
      return { error: "This player's cards changed since your screen last updated, so nothing was added. Check the match events below, then give the card again if it's still needed." };
  }
  // Own goals are credited to the opponent; the player is from the side that conceded.
  const creditedTeam = input.type === "own_goal" ? otherTeam : sideTeam;
  const minute = input.minute != null && Number.isFinite(input.minute) ? Math.max(0, Math.min(130, Math.round(input.minute))) : null;

  const [created] = await db
    .insert(matchEvents)
    .values({ matchId, teamId: creditedTeam, playerId: input.playerId, type: input.type, minute, note: input.note ?? null, createdBy: me.id })
    .returning({ id: matchEvents.id });
  const undo = [created.id];

  let extra = "";
  if (input.playerId && input.type === "yellow") {
    const yellows = await db.query.matchEvents.findMany({
      where: and(eq(matchEvents.matchId, matchId), eq(matchEvents.playerId, input.playerId), eq(matchEvents.type, "yellow")),
    });
    if (yellows.length >= 2) {
      const [red] = await db
        .insert(matchEvents)
        .values({ matchId, teamId: sideTeam, playerId: input.playerId, type: "red", minute, note: SECOND_YELLOW, createdBy: me.id })
        .returning({ id: matchEvents.id });
      undo.push(red.id);
      input = { ...input, type: "red" };
      extra = " Second yellow → red card issued.";
    }
  }
  if (input.playerId && input.type === "red") {
    await db
      .update(players)
      .set({ status: "suspended", statusNote: `Red card in match #${matchId} — suspension length to be set by referee/admin` })
      .where(eq(players.id, input.playerId));
    extra += " Player marked as suspended.";
  }
  if (["goal", "penalty_goal", "own_goal"].includes(input.type)) await recalcScore(matchId);
  await audit(me.id, "event.add", { matchId, ...input });
  refresh(matchId);
  return { ok: `Recorded.${extra}`, undo };
}

export async function removeMatchEvents(eventIds: number[]): Promise<R> {
  // Newest first, so a second-yellow red goes before its yellow.
  for (const id of [...eventIds].sort((a, b) => b - a)) {
    const r = await removeMatchEvent(id);
    if (r.error) return r;
  }
  return { ok: "Undone." };
}

export async function removeMatchEvent(eventId: number): Promise<R> {
  const e = await db.query.matchEvents.findFirst({ where: eq(matchEvents.id, eventId) });
  if (!e) return { error: "Event not found." };
  const { me, error } = await load(e.matchId);
  if (error) return { error };
  await db.delete(matchEvents).where(eq(matchEvents.id, eventId));
  // Taking back a yellow also takes back the red it caused; losing the red lifts the automatic suspension.
  if (e.type === "yellow") await dropOrphanSecondYellowRed(e.matchId, e.playerId);
  if (e.type === "yellow" || e.type === "red") await syncRedSuspension(e.matchId, e.playerId);
  await recalcScore(e.matchId);
  await audit(me.id, "event.remove", { eventId, matchId: e.matchId, type: e.type, playerId: e.playerId, minute: e.minute });
  refresh(e.matchId);
  return {};
}

export async function savePenalties(matchId: number, home: number | null, away: number | null): Promise<R> {
  const { me, error } = await load(matchId);
  if (error) return { error };
  await db.update(matches).set({ homePens: home, awayPens: away, updatedAt: new Date() }).where(eq(matches.id, matchId));
  await audit(me.id, "match.penalties", { matchId, home, away });
  refresh(matchId);
  return { ok: "Shoot-out saved." };
}

export async function saveReport(matchId: number, report: string): Promise<R> {
  const { me, error } = await load(matchId);
  if (error) return { error };
  await db.update(matches).set({ refereeReport: report.slice(0, 5000) || null, updatedAt: new Date() }).where(eq(matches.id, matchId));
  await audit(me.id, "match.report", { matchId });
  refresh(matchId);
  return { ok: "Report saved." };
}

/** The referee watched (or skipped) the tutorial video: don't open it automatically again. */
export async function markTutorialSeen(): Promise<void> {
  const me = await requireReferee();
  if (me.tutorialSeenAt) return;
  await db.update(users).set({ tutorialSeenAt: new Date() }).where(eq(users.id, me.id));
}

/** A referee sets or removes their own photo (shown on match pages next to their name). */
export async function saveMyPhoto(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireReferee();
  let photo: string | null;
  try {
    photo = validImage((fd.get("photo") as string) || null, 300, false);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await db.update(users).set({ photo }).where(eq(users.id, me.id));
  await audit(me.id, photo ? "referee.photo_set" : "referee.photo_removed", {});
  revalidatePath("/", "layout");
  return { ok: photo ? "Photo saved. It shows on the matches you referee." : "Photo removed." };
}
