"use server";

import { count, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { groups, seasons, users } from "@/db/schema";
import { audit, checkPassword, endSession, hashPassword, startSession } from "@/lib/auth";
import { str, type ActionResult } from "@/lib/utils";

export async function login(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const next = str(fd, "next");
  const u = await db._query.users.findFirst({ where: eq(sql`lower(${users.email})`, email) });
  if (!u || !u.active || !(await checkPassword(password, u.passwordHash))) {
    return { error: "Incorrect email or password." };
  }
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, u.id));
  await startSession(u);
  const home = u.role === "admin" ? "/admin" : u.role === "referee" ? "/referee" : "/";
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : home);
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

  const existing = await db._query.seasons.findFirst();
  if (!existing) {
    const [s] = await db
      .insert(seasons)
      .values({ name: "13th Annual Tournament", label: "Winter 2026", startsOn: "2026-12-08", paymentDeadline: "2026-12-02", isActive: true })
      .returning();
    await db.insert(groups).values([
      { seasonId: s.id, name: "A", sortOrder: 0 },
      { seasonId: s.id, name: "B", sortOrder: 1 },
    ]);
  }
  await audit(u.id, "setup.complete", { email });
  await startSession(u);
  redirect("/admin");
}
