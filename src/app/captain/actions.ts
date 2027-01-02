"use server";

import { and, count, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { lineups, matchEvents, matches, players, teams, waivers } from "@/db/schema";
import { STARTERS, parseFormation } from "@/lib/formations";
import { validImage } from "@/lib/images";
import { audit } from "@/lib/auth";
import { LEAGUE } from "@/lib/league";
import { sendEach, sendMail, validEmail } from "@/lib/mail";
import { waiverInviteMail } from "@/lib/mail-templates";
import {
  optInt,
  optStr,
  str,
  token as newToken,
  type ActionResult,
} from "@/lib/utils";

const PHOTO_LOCKED = "Only the league can change or remove it. Message the league.";
const POSITIONS = ["GK", "DEF", "MID", "FWD"];
const cap = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|[\s'-])\p{Ll}/gu, (m) => m.toUpperCase());

async function teamFor(token: string) {
  if (!token || token.length < 16) return null;
  return db.query.teams.findFirst({ where: eq(teams.captainToken, token) });
}

function readPlayer(fd: FormData) {
  const number = optInt(fd, "number");
  const position = optStr(fd, "position");
  const phone = optStr(fd, "phone");
  const email = optStr(fd, "email")?.toLowerCase() ?? null;
  return {
    email: email && !validEmail(email) ? "invalid" : email,
    firstName: cap(str(fd, "firstName")),
    lastName: cap(str(fd, "lastName")),
    jerseyNumber: number,
    position: position && POSITIONS.includes(position) ? position : null,
    phone:
      phone && phone.replace(/\D/g, "").length >= 10
        ? phone
        : phone
          ? "invalid"
          : null,
  };
}

async function numberTaken(
  teamId: number,
  n: number | null,
  exceptId?: number,
) {
  if (n == null) return false;
  const [r] = await db
    .select({ n: count() })
    .from(players)
    .where(
      and(
        eq(players.teamId, teamId),
        eq(players.jerseyNumber, n),
        exceptId ? ne(players.id, exceptId) : undefined,
      ),
    );
  return r.n > 0;
}

export async function captainAddPlayer(
  token: string,
  _: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team)
    return {
      error:
        "This captain link is no longer valid. Ask the league for a new one.",
    };
  const p = readPlayer(fd);
  if (!p.firstName || !p.lastName)
    return { error: "Enter the player's first and last name." };
  if (p.jerseyNumber == null)
    return { error: "Add their shirt number (0–99)." };
  if (p.jerseyNumber < 0 || p.jerseyNumber > 99)
    return { error: "Shirt numbers go from 0 to 99." };
  if (p.phone === "invalid")
    return {
      error: "Enter the full mobile number with area code, or leave it blank.",
    };
  if (p.email === "invalid")
    return { error: "That email address doesn't look right." };
  if (!p.email)
    return { error: "Add their email: it's how they get their waiver link and league updates." };
  let photo: string | null;
  try {
    photo = validImage(optStr(fd, "photo"), 300, false);
  } catch (e) {
    return { error: (e as Error).message };
  }

  const roster = await db.query.players.findMany({
    where: eq(players.teamId, team.id),
  });
  if (roster.length >= LEAGUE.roster.max)
    return {
      error: `Rosters are capped at ${LEAGUE.roster.max} players. Remove someone first or contact the league.`,
    };
  const full = `${p.firstName} ${p.lastName}`.toLowerCase();
  if (roster.some((r) => `${r.firstName} ${r.lastName}`.toLowerCase() === full))
    return { error: `${p.firstName} ${p.lastName} is already on your roster.` };
  if (await numberTaken(team.id, p.jerseyNumber))
    return { error: `Number ${p.jerseyNumber} is already taken on your team.` };

  const isCaptain = fd.get("isCaptain") === "on";
  if (isCaptain)
    await db
      .update(players)
      .set({ isCaptain: false })
      .where(eq(players.teamId, team.id));
  const [created] = await db
    .insert(players)
    .values({ ...p, email: p.email, photo, teamId: team.id, isCaptain, waiverToken: newToken() })
    .returning();
  await audit(null, "captain.player_added", {
    teamId: team.id,
    team: team.name,
    player: `${p.firstName} ${p.lastName}`,
  });

  // With an email on file the link goes out straight away (not for the captain's own row).
  let sent = false;
  let mailError: string | null = null;
  if (validEmail(created.email) && !isCaptain && fd.get("sendNow") === "on") {
    const r = await sendMail(waiverInviteMail(created, team));
    sent = "ok" in r;
    if ("error" in r) mailError = r.error;
    if (sent)
      await db
        .update(players)
        .set({ inviteSentAt: new Date() })
        .where(eq(players.id, created.id));
  }
  revalidatePath("/", "layout");
  return {
    ok: sent
      ? `${p.firstName} added and their waiver link was emailed to ${created.email}.`
      : mailError
        ? `${p.firstName} added, but the email couldn't be sent. Send their link by WhatsApp or text below.`
        : `${p.firstName} added. Now send them their waiver link.`,
  };
}

export async function captainUpdatePlayer(
  token: string,
  playerId: number,
  _: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid." };
  const player = await db.query.players.findFirst({
    where: and(eq(players.id, playerId), eq(players.teamId, team.id)),
    with: { waiver: { columns: { id: true } } },
  });
  if (!player) return { error: "Player not found." };
  const p = readPlayer(fd);
  if (p.jerseyNumber == null)
    return { error: "Add their shirt number (0–99)." };
  if (p.jerseyNumber < 0 || p.jerseyNumber > 99)
    return { error: "Shirt numbers go from 0 to 99." };
  if (p.phone === "invalid")
    return {
      error: "Enter the full mobile number with area code, or leave it blank.",
    };
  if (p.email === "invalid")
    return { error: "That email address doesn't look right." };
  if (!player.waiver && !p.email)
    return { error: "Add their email: it's how they get their waiver link and league updates." };
  // A photo can be added once. After that only an admin can change or remove it.
  let photo: string | null = player.photo;
  if (player.photo) {
    if (optStr(fd, "photo")?.startsWith("data:"))
      return { error: `${player.firstName} already has a photo. ${PHOTO_LOCKED}` };
  } else if (fd.has("photo")) {
    try {
      photo = validImage(optStr(fd, "photo"), 300, false);
    } catch (e) {
      return { error: (e as Error).message };
    }
  }
  if (await numberTaken(team.id, p.jerseyNumber, player.id))
    return { error: `Number ${p.jerseyNumber} is already taken on your team.` };

  // Captains can correct names at any time; a signed waiver keeps the name it was signed with,
  // and every rename is in the activity log.
  if (!p.firstName || !p.lastName) return { error: "Enter the player's first and last name." };
  const names = { firstName: p.firstName, lastName: p.lastName };
  const renamed = names.firstName !== player.firstName || names.lastName !== player.lastName;
  await db
    .update(players)
    .set({
      ...names,
      jerseyNumber: p.jerseyNumber,
      position: p.position,
      phone: p.phone ?? player.phone,
      email: player.waiver ? player.email : p.email,
      photo,
    })
    .where(eq(players.id, player.id));
  await audit(null, "captain.player_updated", {
    teamId: team.id,
    playerId,
    ...(renamed ? { from: `${player.firstName} ${player.lastName}`, to: `${names.firstName} ${names.lastName}`, signed: !!player.waiver } : {}),
  });
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function captainRemovePlayer(
  token: string,
  playerId: number,
): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid." };
  const player = await db.query.players.findFirst({
    where: and(eq(players.id, playerId), eq(players.teamId, team.id)),
  });
  if (!player) return { error: "Player not found." };
  const [signed] = await db
    .select({ n: count() })
    .from(waivers)
    .where(eq(waivers.playerId, playerId));
  const [played] = await db
    .select({ n: count() })
    .from(matchEvents)
    .where(eq(matchEvents.playerId, playerId));
  if (signed.n || played.n)
    return {
      error:
        "This player has signed or has match stats, so only the league can remove them. Message the league.",
    };
  // Otherwise removing and re-adding the player would be a way to swap their photo.
  if (player.photo)
    return {
      error:
        "This player has a photo, so only the league can remove them. Message the league.",
    };
  await db.delete(players).where(eq(players.id, playerId));
  await audit(null, "captain.player_removed", {
    teamId: team.id,
    player: `${player.firstName} ${player.lastName}`,
  });
  revalidatePath("/", "layout");
  return { ok: "Removed." };
}

const RESEND_AFTER = 10 * 60e3;

export async function captainEmailInvite(
  token: string,
  playerId: number,
): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid." };
  const p = await db.query.players.findFirst({
    where: and(eq(players.id, playerId), eq(players.teamId, team.id)),
    with: { waiver: { columns: { id: true } } },
  });
  if (!p) return { error: "Player not found." };
  if (p.waiver) return { error: `${p.firstName} has already signed.` };
  if (!validEmail(p.email))
    return { error: `Add ${p.firstName}'s email first (Edit).` };
  if (p.inviteSentAt && Date.now() - p.inviteSentAt.getTime() < RESEND_AFTER)
    return {
      error: `Already emailed a few minutes ago. Give ${p.firstName} a moment.`,
    };
  const r = await sendMail(waiverInviteMail(p, team));
  if ("error" in r) return r;
  await db
    .update(players)
    .set({ inviteSentAt: new Date() })
    .where(eq(players.id, p.id));
  await audit(null, "captain.invite_emailed", { teamId: team.id, playerId });
  revalidatePath("/", "layout");
  return { ok: `Emailed ${p.firstName}.` };
}

export async function captainEmailAllUnsigned(
  token: string,
): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid." };
  const roster = await db.query.players.findMany({
    where: eq(players.teamId, team.id),
    with: { waiver: { columns: { id: true } } },
  });
  const targets = roster.filter(
    (p) =>
      !p.waiver &&
      !p.isCaptain &&
      validEmail(p.email) &&
      !(p.inviteSentAt && Date.now() - p.inviteSentAt.getTime() < RESEND_AFTER),
  );
  const noEmail = roster.filter(
    (p) => !p.waiver && !p.isCaptain && !validEmail(p.email),
  ).length;
  if (!targets.length)
    return {
      error: noEmail
        ? "Nobody left to email: the others have no email address. Send theirs by WhatsApp."
        : "Everyone with an email has just been sent their link.",
    };
  const r = await sendEach(targets.map((p) => waiverInviteMail(p, team)));
  const ok = targets.filter((p) => !r.failed.includes(p.email!));
  if (ok.length)
    await db
      .update(players)
      .set({ inviteSentAt: new Date() })
      .where(
        inArray(
          players.id,
          ok.map((p) => p.id),
        ),
      );
  await audit(null, "captain.invites_emailed", {
    teamId: team.id,
    sent: r.sent,
  });
  revalidatePath("/", "layout");
  if (!r.sent) return { error: r.error ?? "The emails couldn't be sent." };
  return {
    ok: `Emailed ${r.sent} player${r.sent === 1 ? "" : "s"} their personal link.${noEmail ? ` ${noEmail} without an email: use WhatsApp for them.` : ""}`,
  };
}

export async function captainSaveLineup(
  token: string,
  input: { matchId: number; formation: string; starters: (number | null)[]; bench: number[] },
): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid." };
  const match = await db.query.matches.findFirst({ where: eq(matches.id, input.matchId) });
  if (!match || (match.homeTeamId !== team.id && match.awayTeamId !== team.id)) return { error: "That match isn't one of yours." };
  if (match.status === "finished") return { error: "That match is over. Pick an upcoming one." };
  if (!parseFormation(input.formation)) return { error: "A formation needs 7 outfield players plus the goalkeeper." };
  if (input.starters.length !== STARTERS) return { error: "A lineup has 8 places." };

  const mine = new Set((await db.query.players.findMany({ where: eq(players.teamId, team.id), columns: { id: true } })).map((p) => p.id));
  const starters = input.starters.map((id) => (id != null && mine.has(id) ? id : null));
  const picked = starters.filter((x): x is number => x != null);
  if (new Set(picked).size !== picked.length) return { error: "A player can only be in one place." };
  const bench = [...new Set(input.bench)].filter((id) => mine.has(id) && !picked.includes(id));

  await db
    .insert(lineups)
    .values({ matchId: match.id, teamId: team.id, formation: input.formation, starters, bench })
    .onConflictDoUpdate({ target: [lineups.matchId, lineups.teamId], set: { formation: input.formation, starters, bench, updatedAt: new Date() } });
  await audit(null, "captain.lineup_saved", { teamId: team.id, matchId: match.id, starters: picked.length, bench: bench.length });
  revalidatePath("/", "layout");
  return { ok: picked.length < STARTERS ? `Saved with ${STARTERS - picked.length} empty place${STARTERS - picked.length === 1 ? "" : "s"}.` : "Lineup saved." };
}

/** Captain: set or remove the team logo (shown on the site, fixtures and share images). */
export async function captainSaveLogo(
  token: string,
  _: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const team = await teamFor(token);
  if (!team) return { error: "This captain link is no longer valid." };
  let logo: string | null;
  try {
    logo = validImage(optStr(fd, "logo"), 400, false);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await db.update(teams).set({ logo }).where(eq(teams.id, team.id));
  await audit(null, logo ? "captain.logo_set" : "captain.logo_removed", { teamId: team.id, team: team.name });
  revalidatePath("/", "layout");
  return { ok: logo ? "Logo saved. It now shows everywhere your team appears." : "Logo removed." };
}
