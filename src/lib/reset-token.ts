import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";

/**
 * Password-reset links without a table: uid.expiry.signature, where the signature also covers the
 * current password hash, so a link stops working the moment the password changes (single use).
 */
const secret = () => process.env.AUTH_SECRET || "dev-secret";
const sign = (uid: number, exp: number, hash: string) => createHmac("sha256", secret()).update(`reset:${uid}:${exp}:${hash}`).digest("base64url");

export function makeResetToken(u: Pick<User, "id" | "passwordHash">, hours = 1) {
  const exp = Math.floor(Date.now() / 1000) + hours * 3600;
  return `${u.id}.${exp}.${sign(u.id, exp, u.passwordHash)}`;
}

export async function checkResetToken(token: string): Promise<User | null> {
  const [a, b, sig] = token.split(".");
  const uid = Number(a);
  const exp = Number(b);
  if (!uid || !exp || !sig || exp * 1000 < Date.now()) return null;
  const u = await db.query.users.findFirst({ where: eq(users.id, uid) });
  if (!u || !u.active) return null;
  const want = Buffer.from(sign(uid, exp, u.passwordHash));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? u : null;
}
