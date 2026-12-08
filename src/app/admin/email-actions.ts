"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { contactMessages, players, teams, users, type Team } from "@/db/schema";
import { audit, hashPassword, requireAdmin } from "@/lib/auth";
import { siteUrl } from "@/lib/league";
import { leagueInbox, mailReady, sendEach, sendMail, validEmail, type Mail } from "@/lib/mail";
import { getActiveSeason } from "@/lib/queries";
import { str, type ActionResult } from "@/lib/utils";
import { captainLinkMail, captainLoginMail, waiverInviteMail } from "@/lib/mail-templates";
import { randomInt } from "node:crypto";

export type Audience = "captains" | "players" | "unsigned";

export async function sendAnnouncement(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const season = await getActiveSeason();
  if (!season) return { error: "No active season." };
  const audience = str(fd, "audience") as Audience;
  const subject = str(fd, "subject").slice(0, 150);
  const message = str(fd, "message").slice(0, 8000);
  if (audience !== "unsigned" && (!subject || message.length < 5)) return { error: "Add a subject and a message." };

  const teamList = await db.query.teams.findMany({ where: eq(teams.seasonId, season.id), with: { players: { with: { waiver: { columns: { id: true } } } } } });

  if (audience === "unsigned") {
    const targets = teamList.flatMap((t) => t.players.filter((p) => !p.waiver && validEmail(p.email)).map((p) => ({ p, t })));
    if (!targets.length) return { error: "No unsigned players have an email address. Captains can send links by WhatsApp from their page." };
    const r = await sendEach(targets.map(({ p, t }) => waiverInviteMail(p, t, message || null)));
    if (r.sent) await db.update(players).set({ inviteSentAt: new Date() }).where(inArray(players.id, targets.map((x) => x.p.id)));
    await audit(me.id, "email.waiver_reminders", { sent: r.sent, failed: r.failed.length });
    revalidatePath("/admin", "layout");
    return r.error && !r.sent ? { error: r.error } : { ok: `Sent ${r.sent} personal waiver reminder${r.sent === 1 ? "" : "s"}.${r.failed.length ? ` ${r.failed.length} failed.` : ""}` };
  }

  const emails = [
    ...new Set(
      (audience === "captains" ? teamList.map((t) => t.contactEmail) : teamList.flatMap((t) => t.players.map((p) => p.email)))
        .filter(validEmail)
        .map((e) => e.toLowerCase()),
    ),
  ];
  if (!emails.length) return { error: audience === "captains" ? "No captain has an email address yet. Add one on each team's page." : "No players have an email address yet." };

  // Everyone in Bcc so addresses stay private; Gmail allows ~100 recipients per message.
  const mails: Mail[] = [];
  for (let i = 0; i < emails.length; i += 80) {
    mails.push({
      to: leagueInbox(),
      bcc: emails.slice(i, i + 80),
      subject: `${subject} · Wise SFL`,
      heading: subject,
      lines: message.split(/\n{2,}/),
      cta: { label: "Fixtures & table", url: `${siteUrl()}/matches` },
    });
  }
  const r = await sendEach(mails);
  await audit(me.id, "email.announcement", { audience, subject, recipients: emails.length, ok: !r.error });
  if (r.error || r.failed.length) return { error: r.error ?? "Some batches failed. Check the Gmail account's Sent folder." };
  return { ok: `Sent to ${emails.length} ${audience === "captains" ? "captain" : "player"}${emails.length === 1 ? "" : "s"}.` };
}

export async function sendTestEmail(): Promise<ActionResult> {
  const me = await requireAdmin();
  const r = await sendMail({
    to: me.email,
    subject: "Test email · Wise SFL",
    heading: "Email is working ✓",
    lines: [`This test was sent from the Wise SFL admin by ${me.name}.`, "Contact-form messages, waiver links, confirmations and announcements will go out from this Gmail account."],
    cta: { label: "Open the admin", url: `${siteUrl()}/admin` },
  });
  return "ok" in r ? { ok: `Sent to ${me.email}. Check your inbox (and spam folder).` } : r;
}

export async function emailCaptainLink(teamId: number): Promise<ActionResult> {
  const me = await requireAdmin();
  const team = await db.query.teams.findFirst({ where: eq(teams.id, teamId), with: { season: true } });
  if (!team) return { error: "Team not found." };
  if (!validEmail(team.contactEmail)) return { error: "Add the captain's email in Team details first." };
  const r = await sendMail(captainLinkMail(team));
  if ("error" in r) return r;
  await audit(me.id, "email.captain_link", { teamId, to: team.contactEmail });
  return { ok: `Captain link emailed to ${team.contactEmail}.` };
}

export async function setMessageHandled(id: number, handled: boolean) {
  await requireAdmin();
  await db.update(contactMessages).set({ handled }).where(eq(contactMessages.id, id));
  revalidatePath("/admin", "layout");
}

export async function deleteMessage(id: number) {
  await requireAdmin();
  await db.delete(contactMessages).where(eq(contactMessages.id, id));
  revalidatePath("/admin", "layout");
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\bhfx\b/g, "halifax")
    .replace(/\b(fc|f c|football club)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Paste "email + team" pairs in any common layout (same line, or the email with the team on the next line)
 * to fill in each team's captain email; optionally email every captain their private link straight away.
 */
export async function importCaptainEmails(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const season = await getActiveSeason();
  if (!season) return { error: "No active season." };
  const teamList = await db.query.teams.findMany({ where: eq(teams.seasonId, season.id), with: { season: true } });

  const pairs: { email: string; label: string }[] = [];
  let pending: string | null = null;
  for (const raw of str(fd, "lines").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const found = line.match(/[^\s@,;<>()]+@[^\s@,;<>()]+\.[a-z]{2,}/i)?.[0];
    const rest = found ? line.replace(found, " ").replace(/[,;:|–—-]+/g, " ").trim() : line;
    if (found && norm(rest)) pairs.push({ email: found.toLowerCase(), label: rest });
    else if (found) pending = found.toLowerCase();
    else if (pending) {
      pairs.push({ email: pending, label: line });
      pending = null;
    }
  }
  if (!pairs.length) return { error: "No email + team pairs found. Put each email next to (or right above) its team name." };

  const matched: { team: (typeof teamList)[number]; email: string }[] = [];
  const unmatched: string[] = [];
  for (const p of pairs) {
    const n = norm(p.label);
    const team =
      teamList.find((t) => norm(t.name) === n) ??
      teamList.find((t) => norm(t.name).includes(n) || n.includes(norm(t.name))) ??
      teamList.find((t) => norm(t.shortName) === n);
    if (team && validEmail(p.email)) matched.push({ team, email: p.email });
    else unmatched.push(`${p.label} (${p.email})`);
  }
  for (const m of matched) await db.update(teams).set({ contactEmail: m.email }).where(eq(teams.id, m.team.id));
  await audit(me.id, "teams.captain_emails_imported", { matched: matched.map((m) => m.team.name), unmatched });

  let sentNote = "";
  if (fd.get("logins") === "on") {
    const r = await createLogins(matched.map((m) => ({ ...m.team, contactEmail: m.email })), fd.get("send") === "on");
    sentNote = `\n\n${r}`;
  } else if (fd.get("send") === "on") {
    const r = await sendEach(matched.map((m) => captainLinkMail({ ...m.team, contactEmail: m.email })));
    sentNote = r.error && !r.sent ? ` Emails not sent: ${r.error}` : ` Captain links emailed to ${r.sent}.${r.failed.length ? ` ${r.failed.length} failed.` : ""}`;
  }
  revalidatePath("/admin", "layout");
  const missing = teamList.filter((t) => !matched.some((m) => m.team.id === t.id) && !validEmail(t.contactEmail)).map((t) => t.name);
  return {
    ok:
      `Saved ${matched.length} captain email${matched.length === 1 ? "" : "s"}: ${matched.map((m) => m.team.name).join(", ")}.` +
      sentNote +
      (unmatched.length ? ` Couldn't match: ${unmatched.join("; ")}.` : "") +
      (missing.length ? ` Still no captain email: ${missing.join(", ")}.` : ""),
  };
}

const WORDS = ["goal", "pitch", "boots", "volley", "header", "corner", "keeper", "striker", "winger", "tackle", "derby", "trophy", "rocket", "panna", "nutmeg", "rabona", "chip", "curl", "bicycle", "captain", "eagle", "falcon", "lion", "tiger", "shadow", "storm", "thunder", "flash", "blaze", "comet"];
/** Easy to read out over WhatsApp, hard to guess: word-word-1234. */
const newPassword = () => `${WORDS[randomInt(WORDS.length)]}-${WORDS[randomInt(WORDS.length)]}-${randomInt(1000, 10000)}`;

/** Create a captain (team) login for each team that has a captain email but no login yet. Returns a report with the passwords. */
async function createLogins(teamRows: (Team & { season?: { name: string } | null })[], send: boolean) {
  const lines: string[] = [];
  const skipped: string[] = [];
  let mailed = 0;
  for (const t of teamRows) {
    const email = t.contactEmail?.toLowerCase();
    if (!validEmail(email)) continue;
    const existingForTeam = await db.query.users.findFirst({ where: eq(users.teamId, t.id) });
    if (existingForTeam) {
      skipped.push(`${t.name} (already has a login: ${existingForTeam.email})`);
      continue;
    }
    const clash = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (clash) {
      skipped.push(`${t.name} (${email} is already used by another account)`);
      continue;
    }
    const password = newPassword();
    await db.insert(users).values({ name: t.captainName || `${t.name} captain`, email, role: "team", teamId: t.id, passwordHash: await hashPassword(password) });
    lines.push(`${t.name} — ${email} — ${password}`);
    if (send && "ok" in (await sendMail(captainLoginMail(t, email, password)))) mailed++;
  }
  await audit(null, "teams.captain_logins_created", { created: lines.length, skipped: skipped.length });
  return [
    lines.length ? `Captain logins created (copy these now, they won't be shown again):\n${lines.join("\n")}` : "No new logins were needed.",
    send && lines.length ? `Login details emailed to ${mailed} of ${lines.length} captains.` : "",
    skipped.length ? `Skipped: ${skipped.join("; ")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function createCaptainLogins(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const season = await getActiveSeason();
  if (!season) return { error: "No active season." };
  const teamList = await db.query.teams.findMany({ where: eq(teams.seasonId, season.id), with: { season: true } });
  if (!teamList.some((t) => validEmail(t.contactEmail))) return { error: "No team has a captain email yet. Paste them above first." };
  const report = await createLogins(teamList, fd.get("send") === "on" && mailReady());
  await audit(me.id, "teams.captain_logins_requested", {});
  revalidatePath("/admin", "layout");
  return { ok: report };
}
