"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { sponsors, type SponsorTier } from "@/db/schema";
import { audit, requireAdmin } from "@/lib/auth";
import { validImage } from "@/lib/images";
import { bool, optInt, optStr, str, type ActionResult } from "@/lib/utils";

const TIERS: SponsorTier[] = ["title", "gold", "silver", "bronze"];

function readUrl(v: string | null): string | null | "invalid" {
  if (!v) return null;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    return u.hostname.includes(".") ? u.toString() : "invalid";
  } catch {
    return "invalid";
  }
}

export async function saveSponsor(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = optInt(fd, "id");
  const name = str(fd, "name");
  if (!name) return { error: "Enter the sponsor's name." };
  const tier = (TIERS.includes(str(fd, "tier") as SponsorTier) ? str(fd, "tier") : "bronze") as SponsorTier;
  const url = readUrl(optStr(fd, "url"));
  if (url === "invalid") return { error: "That website address doesn't look right." };
  let logo: string | null;
  try {
    logo = validImage(optStr(fd, "logo"), 400);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const values = { name, tier, url, logo, blurb: optStr(fd, "blurb"), sortOrder: optInt(fd, "sortOrder") ?? 0, active: bool(fd, "active") };
  if (id) await db.update(sponsors).set(values).where(eq(sponsors.id, id));
  else await db.insert(sponsors).values(values);
  await audit(me.id, id ? "sponsor.update" : "sponsor.create", { name, tier });
  revalidatePath("/", "layout");
  return { ok: id ? "Saved." : `${name} added. It now shows on the Sponsors page and in the footer.` };
}

export async function deleteSponsor(id: number): Promise<ActionResult> {
  const me = await requireAdmin();
  const s = await db.query.sponsors.findFirst({ where: eq(sponsors.id, id) });
  if (!s) return { error: "Sponsor not found." };
  await db.delete(sponsors).where(eq(sponsors.id, id));
  await audit(me.id, "sponsor.delete", { name: s.name });
  revalidatePath("/", "layout");
  return { ok: "Removed." };
}
