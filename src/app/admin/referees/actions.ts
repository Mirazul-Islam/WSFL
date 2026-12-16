"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { matches, users, type User } from "@/db/schema";
import { audit, hashPassword, requireAdmin } from "@/lib/auth";
import { validImage } from "@/lib/images";
import { mailReady, sendMail, validEmail } from "@/lib/mail";
import { refereeScheduleMail } from "@/lib/mail-templates";
import { getActiveSeason } from "@/lib/queries";
import { parseReferees, planAssignments, type PlanRef } from "@/lib/referee-schedule";
import { newPassword } from "@/lib/temp-password";
import { formatShortDay, formatTime } from "@/lib/time";

export type RefRow = {
  name: string;
  email: string | null;
  /** new: login will be / was created · referee / admin: existing account · captain: captain login that now also referees · missing: no email and no account by that name */
  account: "new" | "referee" | "admin" | "captain" | "missing";
  team?: string;
  password?: string;
  games: string[];
  notes: string[];
};
export type RefImportState = { error?: string; saved?: boolean; rows?: RefRow[]; open?: string[]; mailed?: string; replaced?: number } | null;

/**
 * Admin → Referees: paste "Name | email | availability" lines. "Preview" shows exactly what will happen;
 * "Save" creates the logins (passwords shown once), assigns the games and can email each referee.
 */
export async function importReferees(_: RefImportState, fd: FormData): Promise<RefImportState> {
  const me = await requireAdmin();
  const save = fd.get("intent") === "save";
  const replace = fd.get("replace") === "on";
  const season = await getActiveSeason();
  if (!season) return { error: "No active season." };

  const lines = parseReferees(String(fd.get("lines") ?? ""));
  if (!lines.length) return { error: "Nothing to read. Put one referee per line: Name | email | Dec 22 9pm; Dec 23" };
  const badEmail = lines.filter((l) => l.email && !validEmail(l.email));
  if (badEmail.length) return { error: `Check these emails: ${badEmail.map((l) => l.email).join(", ")}` };

  // Who is who: existing account by email, else an existing referee with the same name.
  const all = await db.query.users.findMany();
  const teamName = new Map((await db.query.teams.findMany({ columns: { id: true, name: true } })).map((t) => [t.id, t.name]));
  const byName = (n: string) => all.filter((u) => u.name.trim().toLowerCase() === n.trim().toLowerCase() && (u.role === "referee" || u.canReferee));
  type Who = { line: (typeof lines)[number]; user: User | null; key: string };
  const who: Who[] = lines.map((l, i) => {
    const user = (l.email ? all.find((u) => u.email.toLowerCase() === l.email) : byName(l.name).length === 1 ? byName(l.name)[0] : null) ?? null;
    return { line: l, user, key: `r${i}` };
  });

  const ms = await db.query.matches.findMany({
    where: and(eq(matches.seasonId, season.id), eq(matches.status, "scheduled"), isNotNull(matches.kickoffAt)),
    with: { homeTeam: true, awayTeam: true },
  });
  const upcoming = ms.filter((m) => m.kickoffAt!.getTime() > Date.now() - 3600e3);
  const refs: PlanRef[] = who
    .filter((w) => w.user || w.line.email)
    .map((w) => ({ key: w.key, name: w.line.name, userId: w.user?.id ?? null, teamId: w.user?.role === "team" ? (w.user.teamId ?? null) : null, slots: w.line.slots }));
  const plan = planAssignments(
    refs,
    upcoming.map((m) => ({ id: m.id, kickoffAt: m.kickoffAt!, homeTeamId: m.homeTeamId, awayTeamId: m.awayTeamId, refereeId: m.refereeId, field: m.field })),
    replace,
  );
  const byId = new Map(upcoming.map((m) => [m.id, m]));
  const label = (id: number) => {
    const m = byId.get(id)!;
    return `${formatShortDay(m.kickoffAt!)} · ${formatTime(m.kickoffAt!)} · ${m.homeTeam?.name ?? m.homeLabel ?? "TBD"} v ${m.awayTeam?.name ?? m.awayLabel ?? "TBD"}${m.field ? ` · ${m.field}` : ""}`;
  };

  const rows: RefRow[] = who.map((w) => ({
    name: w.line.name,
    email: w.line.email ?? w.user?.email ?? null,
    account: !w.user ? (w.line.email ? "new" : "missing") : w.user.role === "team" ? "captain" : w.user.role === "admin" ? "admin" : "referee",
    team: w.user?.role === "team" && w.user.teamId ? teamName.get(w.user.teamId) : undefined,
    games: plan.assign.filter((a) => a.refKey === w.key).map((a) => label(a.matchId)),
    notes: [
      ...(!w.user && !w.line.email ? ["No email yet, so no login. Add their email to this line and run it again."] : []),
      ...w.line.bad.map((b) => `Couldn't read “${b}”`),
      ...(w.line.slots.length ? [] : ["No dates found on this line."]),
      ...(plan.notes[w.key] ?? []),
    ],
  }));
  const replaced = replace ? plan.assign.filter((a) => byId.get(a.matchId)?.refereeId).length : 0;
  const open = plan.open.map(label);
  if (!save) return { rows, open, replaced };

  // ── Save
  const ids = new Map<string, number>();
  for (const [i, w] of who.entries()) {
    const row = rows[i];
    if (w.user) {
      ids.set(w.key, w.user.id);
      const patch: Partial<User> = {};
      if (w.user.role === "team" && !w.user.canReferee) patch.canReferee = true;
      if (!w.user.active) patch.active = true;
      if (Object.keys(patch).length) await db.update(users).set(patch).where(eq(users.id, w.user.id));
    } else if (w.line.email) {
      const password = newPassword();
      const [u] = await db.insert(users).values({ name: w.line.name, email: w.line.email, role: "referee", passwordHash: await hashPassword(password) }).returning();
      ids.set(w.key, u.id);
      row.password = password;
    }
  }
  for (const a of plan.assign) {
    const uid = ids.get(a.refKey);
    if (uid) await db.update(matches).set({ refereeId: uid }).where(eq(matches.id, a.matchId));
  }

  let mailed: string | undefined;
  if (fd.get("send") === "on") {
    if (!mailReady()) mailed = "Emails not sent: Gmail isn't set up yet (Admin → Email).";
    else {
      let n = 0, failed = 0;
      for (const r of rows) {
        if (!r.email || r.account === "missing" || (!r.password && !r.games.length)) continue;
        const res = await sendMail(refereeScheduleMail(r.name, r.email, r.password ?? null, r.games, r.account === "captain"));
        if ("ok" in res) n++;
        else failed++;
      }
      mailed = `Emailed ${n} referee${n === 1 ? "" : "s"}${failed ? `; ${failed} failed (see Admin → Email → Recent emails)` : ""}.`;
    }
  }
  await audit(me.id, "referees.imported", {
    created: rows.filter((r) => r.password).map((r) => r.name),
    assigned: plan.assign.length,
    replace,
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/referee");
  return { saved: true, rows, open, mailed, replaced };
}

/** Admin uploads (or removes) a referee's photo. Shown on match pages and the Match officials page. */
export async function setRefereePhoto(userId: number, _: { ok?: string; error?: string } | null, fd: FormData): Promise<{ ok?: string; error?: string }> {
  const me = await requireAdmin();
  let photo: string | null;
  try {
    photo = validImage((fd.get("photo") as string) || null, 300, false);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "That image didn't work." };
  }
  const [u] = await db.update(users).set({ photo }).where(eq(users.id, userId)).returning({ name: users.name });
  if (!u) return { error: "Referee not found." };
  await audit(me.id, photo ? "referee.photo_set_by_admin" : "referee.photo_removed_by_admin", { userId, name: u.name });
  revalidatePath("/admin/referees");
  revalidatePath("/officials");
  return { ok: photo ? `Photo saved for ${u.name}.` : `Photo removed for ${u.name}.` };
}
