import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { waivers } from "@/db/schema";
import { PrintButton } from "@/components/print-button";
import { WaiverDocument } from "@/components/waiver-document";

export const metadata = { title: "Signed waiver" };

export default async function SignedWaiver({ params }: { params: Promise<{ id: string }> }) {
  const w = await db._query.waivers.findFirst({ where: eq(waivers.id, Number((await params).id)), with: { player: { with: { team: true } } } });
  if (!w) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex justify-end"><PrintButton /></div>
      <WaiverDocument waiver={w} teamName={w.player.team.name} />
    </div>
  );
}
