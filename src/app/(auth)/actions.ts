"use server";

import { count, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { importWinter2026 } from "@/lib/schedule-2026";
import { audit, checkPassword, endSession, hashPassword, startSession } from "@/lib/auth";
import { siteUrl } from "@/lib/league";
import { mailReady, sendMail } from "@/lib/mail";
import { passwordResetMail } from "@/lib/mail-templates";
import { checkResetToken, makeResetToken } from "@/lib/reset-token";
import { str, type ActionResult } from "@/lib/utils";

const homeFor = (role: string) => (role === "admin" ? "/admin" : role === "referee" ? "/referee" : role === "team" ? "/my-team" : "/");

export async function login(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const next = str(fd, "next");
  const u = await db.query.users.findFirst({ where: eq(sql`lower(${users.email})`, email) });
  if (!u || !u.active || !(await checkPassword(password, u.passwordHash))) {
    return { error: "Incorrect email or password." };
  }
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, u.id));
  await startSession(u);
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : homeFor(u.role));
}

export async function logout() {
  await endSession();
  redirect("/login");
}

/** First-run setup: only works while there are no users at all. */
export async function setup(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const [{ n }] = await db.select({ n: count() }).from(users);
  if (n > 0) return { error: "Setup has already been completed." };
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (!name || !email.includes("@")) return { error: "Enter your name and a valid email." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const [u] = await db.insert(users).values({ name, email, passwordHash: await hashPassword(password), role: "admin" }).returning();

  // Load the current season (teams + full schedule) so the site is ready immediately.
  const existing = await db.query.seasons.findFirst();
  if (!existing) await importWinter2026();
  await audit(u.id, "setup.complete", { email });
  revalidatePath("/", "layout");
  await startSession(u);
  redirect("/admin");
}

export async function requestPasswordReset(_: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!mailReady()) return { error: "Password emails aren't set up yet. Ask a league admin to reset it for you." };
  const email = str(fd, "email").toLowerCase();
  const u = email ? await db.query.users.findFirst({ where: eq(sql`lower(${users.email})`, email) }) : null;
  if (u?.active) {
    await sendMail(passwordResetMail(u.email, u.name, `${siteUrl()}/reset?t=${makeResetToken(u)}`));
    await audit(u.id, "user.password_reset_requested", { email });
  }
  // Same answer either way, so nobody can test which emails have accounts.
  return { ok: "If that email has a Wise SFL login, a reset link is on its way. Check your inbox and spam folder." };
}

export async function resetPassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const u = await checkResetToken(str(fd, "t"));
  if (!u) return { error: "This link has expired or was already used. Ask for a new one." };
  const password = str(fd, "password");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== str(fd, "confirm")) return { error: "The two passwords don't match." };
  await db.update(users).set({ passwordHash: await hashPassword(password), lastLoginAt: new Date() }).where(eq(users.id, u.id));
  await audit(u.id, "user.password_reset", {});
  await startSession(u);
  redirect(homeFor(u.role));
}
