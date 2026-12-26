import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { sponsors, type Sponsor, type SponsorTier } from "@/db/schema";

export const SPONSOR_TIERS: Record<SponsorTier, { label: string; order: number }> = {
  title: { label: "Title sponsor", order: 0 },
  gold: { label: "Gold sponsor", order: 1 },
  silver: { label: "Silver sponsor", order: 2 },
  bronze: { label: "Bronze sponsor", order: 3 },
};

/** Sponsors shown on the site, best tier first. Never throws: a sponsor list must not take a page down. */
export async function getSponsors(): Promise<Sponsor[]> {
  try {
    const list = await db.query.sponsors.findMany({ where: eq(sponsors.active, true), orderBy: [asc(sponsors.sortOrder), asc(sponsors.id)] });
    return list.sort((a, b) => SPONSOR_TIERS[a.tier].order - SPONSOR_TIERS[b.tier].order);
  } catch {
    return [];
  }
}
