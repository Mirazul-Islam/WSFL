import "server-only";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { imageUrlSql } from "@/db/image-column";
import { auditLog, users, type Role, type User } from "@/db/schema";
import { SESSION_COOKIE, SESSION_DAYS, signSession, verifySession } from "./session";

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const checkPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function startSession(user: User) {
  const token = await signSession({ uid: user.id, role: user.role, name: user.name, ref: user.canReferee || undefined });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Current signed-in user, re-validated against the database (deactivated users are rejected). */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s) return null;
  const u = await db.query.users.findFirst({
    columns: { photo: false },
    extras: { photo: imageUrlSql(users.photo).as("photo") },
    where: eq(users.id, s.uid),
  });
  if (!u || !u.active) return null;
  return u;
});

/** Guard for pages and server actions. Admins pass every role check (super access). */
export async function requireRole(...roles: Role[]): Promise<User> {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (u.role !== "admin" && !roles.includes(u.role)) redirect("/login?denied=1");
  return u;
}

export const requireAdmin = () => requireRole("admin");
/** Referees, admins, and captains who also referee. */
export const canReferee = (u: Pick<User, "role" | "canReferee">) => u.role === "admin" || u.role === "referee" || u.canReferee;

export async function requireReferee(): Promise<User> {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!canReferee(u)) redirect("/login?denied=1");
  return u;
}

export async function audit(userId: number | null, action: string, details?: unknown) {
  try {
    await db.insert(auditLog).values({
      userId,
      action,
      details: details === undefined ? null : typeof details === "string" ? details : JSON.stringify(details),
    });
  } catch (e) {
    console.error("audit failed", e);
  }
}
