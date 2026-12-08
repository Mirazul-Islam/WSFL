import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { players } from "@/db/schema";
import { voidWaiver } from "@/app/admin/actions";
import { PlayerForm } from "@/components/admin-forms";
import { CopyButton, ShareWhatsApp } from "@/components/copy-button";
import { ActionButton } from "@/components/forms";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { siteUrl } from "@/lib/league";
import { formatFull } from "@/lib/time";

export const metadata = { title: "Player" };

export default async function AdminPlayer({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const p = await db._query.players.findFirst({ where: eq(players.id, id), with: { team: true, waiver: true } });
  if (!p) notFound();
  const link = `${siteUrl()}/waiver/${p.waiverToken}`;
  return (
    <div className="space-y-6">
      <AdminHeader title={`${p.firstName} ${p.lastName}`} sub={<Link href={`/admin/teams/${p.teamId}`} className="text-gold">← {p.team.name}</Link>} />
      <Panel title="Waiver">
        {p.waiver ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              <span className="pill mr-2 bg-win/10 text-green-400">Signed ✓</span>
              by {p.waiver.fullName} on {formatFull(p.waiver.signedAt)} (version {p.waiver.version})
            </p>
            <div className="flex gap-2">
              <Link href={`/admin/waivers/${p.waiver.id}`} className="btn-ghost btn-sm">View document</Link>
              <ActionButton action={voidWaiver.bind(null, p.id)} confirm="Void this waiver? The player will need to sign again." variant="danger" className="btn-sm">Void &amp; request re-sign</ActionButton>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted"><span className="pill mr-2 bg-amber-500/15 text-amber-300">Pending</span>Send this personal link to the player:</p>
            <div className="flex gap-2">
              <CopyButton text={link} />
              <ShareWhatsApp text={`Hi ${p.firstName}, please sign your Wise SFL waiver before your first match: ${link}`} />
              {p.email && <a className="btn-ghost btn-sm" href={`mailto:${p.email}?subject=${encodeURIComponent("Wise SFL — please sign your waiver")}&body=${encodeURIComponent(`Hi ${p.firstName},\n\nPlease sign your Wise SFL participant waiver before your first match:\n${link}\n\nThanks!`)}`}>Email</a>}
            </div>
          </div>
        )}
      </Panel>
      <Panel title="Player details">
        <PlayerForm player={p} teamId={p.teamId} />
      </Panel>
    </div>
  );
}
