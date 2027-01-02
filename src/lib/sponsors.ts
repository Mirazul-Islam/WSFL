import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { imageUrlSql } from "@/db/image-column";
import { sponsors, type Sponsor, type SponsorTier } from "@/db/schema";

export const SPONSOR_TIERS: Record<SponsorTier, { label: string; order: number }> = {
  title: { label: "Title sponsor", order: 0 },
  gold: { label: "Gold sponsor", order: 1 },
  silver: { label: "Silver sponsor", order: 2 },
  bronze: { label: "Bronze sponsor", order: 3 },
};

/** Active sponsors, best tier first. Public pages read this through lib/public-data.ts. */
export async function loadSponsors(): Promise<Sponsor[]> {
  const list = await db.query.sponsors.findMany({
    columns: { logo: false },
    extras: { logo: imageUrlSql(sponsors.logo).as("logo") },
    where: eq(sponsors.active, true),
    orderBy: [asc(sponsors.sortOrder), asc(sponsors.id)],
  });
  return list.sort((a, b) => SPONSOR_TIERS[a.tier].order - SPONSOR_TIERS[b.tier].order);
}
