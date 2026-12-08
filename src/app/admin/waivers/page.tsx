import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CopyButton } from "@/components/copy-button";
import { AdminHeader } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { siteUrl } from "@/lib/league";
import { getActiveSeason, getRosters, getTeams } from "@/lib/queries";
import { formatFull } from "@/lib/time";
import { cn } from "@/lib/utils";
import { WAIVER_VERSION } from "@/lib/waiver";

export const metadata = { title: "Waivers" };

export default async function AdminWaivers({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const show = (await searchParams).show ?? "pending";
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="Waivers" />;
  const teamList = await getTeams(season.id);
  const roster = await getRosters(teamList.map((t) => t.id));
  const signed = roster.filter((p) => p.waiver).length;
  const list = roster.filter((p) => (show === "pending" ? !p.waiver : show === "signed" ? p.waiver : true));

  return (
    <div>
      <AdminHeader title="Waivers" sub={`${signed} of ${roster.length} players signed · current version ${WAIVER_VERSION}`}>
        <Link href="/waiver/preview" target="_blank" className="btn-ghost">Preview waiver ↗</Link>
      </AdminHeader>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-surface-3">
        <div className="h-full bg-gold" style={{ width: `${roster.length ? (signed / roster.length) * 100 : 0}%` }} />
      </div>
      <div className="mb-6 inline-flex rounded-xl border border-line bg-surface p-1">
        {[["pending", "Pending"], ["signed", "Signed"], ["all", "All"]].map(([k, l]) => (
          <Link key={k} href={`/admin/waivers?show=${k}`} className={cn("rounded-lg px-4 py-1.5 text-sm font-medium", show === k ? "bg-gold text-ink" : "text-muted hover:text-fg")}>{l}</Link>
        ))}
      </div>
      <div className="space-y-6">
        {teamList.map((t) => {
          const ps = list.filter((p) => p.teamId === t.id);
          if (!ps.length) return null;
          return (
            <section key={t.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
                <Link href={`/admin/teams/${t.id}`} className="flex items-center gap-2 font-semibold hover:text-gold"><TeamBadge team={t} size={22} />{t.name}</Link>
                <CopyButton text={`${siteUrl()}/captain/${t.captainToken}`} label="Copy captain link" />
              </div>
              <ul className="divide-y divide-line">
                {ps.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
                    <Avatar name={`${p.firstName} ${p.lastName}`} photo={p.photo} size={28} />
                    <Link href={`/admin/players/${p.id}`} className="flex-1 font-medium hover:text-gold">{p.firstName} {p.lastName}</Link>
                    {p.waiver ? (
                      <>
                        <span className="text-xs text-muted">{formatFull(p.waiver.signedAt)}</span>
                        <Link href={`/admin/waivers/${p.waiver.id}`} className="pill bg-win/10 text-green-400">View ✓</Link>
                      </>
                    ) : (
                      <>
                        <span className="pill bg-amber-500/15 text-amber-300">Pending</span>
                        <CopyButton text={`${siteUrl()}/waiver/${p.waiverToken}`} label="Copy link" />
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {list.length === 0 && <div className="card py-14 text-center text-muted">{show === "pending" ? "🎉 Every player has signed." : "Nothing here."}</div>}
      </div>
    </div>
  );
}
