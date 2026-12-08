import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CopyButton } from "@/components/copy-button";
import { AdminHeader } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { LEAGUE, siteUrl } from "@/lib/league";
import { getActiveSeason, getRosters, getTeams } from "@/lib/queries";
import { formatFull } from "@/lib/time";
import { cn } from "@/lib/utils";
import { WAIVER_VERSION } from "@/lib/waiver";

export const metadata = { title: "Waivers" };

export default async function AdminWaivers({ searchParams }: { searchParams: Promise<{ show?: string; team?: string }> }) {
  const sp = await searchParams;
  const show = sp.show ?? "pending";
  const teamFilter = sp.team ? Number(sp.team) : null;
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="Waivers" />;
  const teamList = await getTeams(season.id);
  const roster = await getRosters(teamList.map((t) => t.id));
  const signed = roster.filter((p) => p.waiver).length;
  const list = roster.filter((p) => (show === "pending" ? !p.waiver : show === "signed" ? p.waiver : true));
  const shownTeams = teamList.filter((t) => !teamFilter || t.id === teamFilter);
  const q = (o: { show?: string; team?: number | null }) => {
    const s = o.show ?? show;
    const t = o.team === undefined ? teamFilter : o.team;
    return `/admin/waivers?show=${s}${t ? `&team=${t}` : ""}`;
  };

  return (
    <div>
      <AdminHeader title="Waivers" sub={`${signed} of ${roster.length} players signed · current version ${WAIVER_VERSION}`}>
        <a href="/admin/waivers/export" className="btn-ghost">Matchday sheet (CSV) ↓</a>
        <Link href="/waiver/preview" target="_blank" className="btn-ghost">Preview waiver ↗</Link>
      </AdminHeader>

      {/* ───── Every team at a glance ───── */}
      <div className="mb-8 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {teamList.map((t) => {
          const ps = roster.filter((p) => p.teamId === t.id);
          const s = ps.filter((p) => p.waiver).length;
          const state = ps.length === 0 ? "empty" : s === ps.length ? "done" : "pending";
          return (
            <Link
              key={t.id}
              href={q({ team: teamFilter === t.id ? null : t.id, show: "all" })}
              className={cn("card flex items-center gap-3 p-3.5 transition hover:border-line-2", teamFilter === t.id && "border-gold")}
            >
              <TeamBadge team={t} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{t.name}</p>
                <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div className="bg-win" style={{ width: `${(s / LEAGUE.roster.max) * 100}%` }} />
                  <div className="bg-amber-400/70" style={{ width: `${((ps.length - s) / LEAGUE.roster.max) * 100}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-muted">
                  {ps.length} player{ps.length === 1 ? "" : "s"}
                  {ps.length > 0 && ps.length < LEAGUE.roster.min && <span className="text-amber-300"> · under {LEAGUE.roster.min}</span>}
                  {!t.contactEmail && !t.contactPhone && <span className="text-amber-300"> · no captain contact</span>}
                </p>
              </div>
              <span
                className={cn(
                  "pill shrink-0 tabular-nums",
                  state === "done" ? "bg-win/10 text-green-400" : state === "empty" ? "bg-loss/15 text-red-300" : "bg-amber-500/15 text-amber-300",
                )}
              >
                {state === "empty" ? "No players yet" : state === "done" ? `All ${s} ✓` : `${s}/${ps.length} signed`}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-line bg-surface p-1">
          {[
            ["pending", "Not signed"],
            ["signed", "Signed"],
            ["all", "Everyone"],
          ].map(([k, l]) => (
            <Link key={k} href={q({ show: k })} className={cn("rounded-lg px-4 py-1.5 text-sm font-medium", show === k ? "bg-gold text-ink" : "text-muted hover:text-fg")}>
              {l}
            </Link>
          ))}
        </div>
        {teamFilter && (
          <Link href={q({ team: null })} className="text-sm text-gold">
            Show all teams ✕
          </Link>
        )}
      </div>

      <div className="space-y-6">
        {shownTeams.map((t) => {
          const ps = list.filter((p) => p.teamId === t.id);
          if (!ps.length) return null;
          return (
            <section key={t.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
                <Link href={`/admin/teams/${t.id}`} className="flex items-center gap-2 font-semibold hover:text-gold">
                  <TeamBadge team={t} size={22} />
                  {t.name}
                </Link>
                <CopyButton text={`${siteUrl()}/captain/${t.captainToken}`} label="Copy captain link" />
              </div>
              <ul className="divide-y divide-line">
                {ps.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
                    <span className="w-7 text-center font-display text-lg text-muted">{p.jerseyNumber ?? "–"}</span>
                    <Avatar name={`${p.firstName} ${p.lastName}`} photo={p.photo} size={28} />
                    <Link href={`/admin/players/${p.id}`} className="min-w-0 flex-1 font-medium hover:text-gold">
                      {p.firstName} {p.lastName}
                      {p.isCaptain && <span className="ml-1.5 text-xs font-bold text-gold">C</span>}
                    </Link>
                    {p.waiver ? (
                      <>
                        {p.waiver.isMinor && <span className="pill bg-sky-500/15 text-sky-300">Under 19 · guardian signed</span>}
                        {!p.waiver.mediaConsent && <span className="pill bg-surface-3 text-muted">No photos</span>}
                        {p.waiver.version !== WAIVER_VERSION && <span className="pill bg-surface-3 text-muted">v{p.waiver.version}</span>}
                        <span className="text-xs text-muted">{formatFull(p.waiver.signedAt)}</span>
                        <Link href={`/admin/waivers/${p.waiver.id}`} className="pill bg-win/10 text-green-400 hover:bg-win/20">
                          View ✓
                        </Link>
                      </>
                    ) : (
                      <>
                        {p.inviteSentAt && <span className="text-xs text-muted">emailed {formatFull(p.inviteSentAt)}</span>}
                        <span className="pill bg-amber-500/15 text-amber-300">Not signed</span>
                        <CopyButton text={`${siteUrl()}/waiver/${p.waiverToken}`} label="Copy link" />
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {list.filter((p) => !teamFilter || p.teamId === teamFilter).length === 0 && (
          <div className="card py-14 text-center text-muted">{show === "pending" ? "🎉 Every player has signed." : "Nothing here."}</div>
        )}
      </div>
    </div>
  );
}
