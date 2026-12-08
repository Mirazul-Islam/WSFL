"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { contactMessages, players, teams } from "@/db/schema";
import { audit, requireAdmin } from "@/lib/auth";
import { siteUrl } from "@/lib/league";
import { leagueInbox, sendEach, sendMail, validEmail, type Mail } from "@/lib/mail";
import { getActiveSeason } from "@/lib/queries";
import { str, type ActionResult } from "@/lib/utils";
import { captainLinkMail, waiverInviteMail } from "@/lib/mail-templates";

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
