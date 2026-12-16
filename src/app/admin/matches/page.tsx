import { inArray } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createKnockouts } from "@/app/admin/actions";
import { ActionButton } from "@/components/forms";
import { ScheduleSync } from "@/components/schedule-sync";
import { AdminHeader } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { STAGE_LABEL, STATUS_LABEL } from "@/lib/league";
import { getActiveSeason, getMatches, type MatchWithTeams } from "@/lib/queries";
import { dayLabel, formatTime, localDateKey , kickoffTime, kickoffDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = { title: "Schedule" };

export default async function AdminMatches({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const filter = (await searchParams).filter ?? "all";
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="Schedule" sub="Create a season first." />;
  const all = await getMatches(season.id);
  const refIds = [...new Set(all.map((m) => m.refereeId).filter(Boolean))] as number[];
  const refs = refIds.length ? await db.query.users.findMany({ where: inArray(users.id, refIds), columns: { id: true, name: true } }) : [];
  const list = all.filter((m) =>
    filter === "open" ? m.status !== "finished" && m.status !== "cancelled" : filter === "noref" ? !m.refereeId && m.status === "scheduled" : filter === "results" ? m.status === "finished" : true,
  );
  const byDay = new Map<string, MatchWithTeams[]>();
  for (const m of list) {
    const k = m.kickoffAt ? localDateKey(m.kickoffAt) : "tbc";
    byDay.set(k, [...(byDay.get(k) ?? []), m]);
  }
  const hasKnockouts = all.some((m) => m.stage === "semi" || m.stage === "final");
  const knockoutsTbd = all.some((m) => (m.stage === "semi" || m.stage === "final") && m.status === "scheduled" && (!m.homeTeamId || !m.awayTeamId));

  return (
    <div>
      <AdminHeader title="Schedule" sub={`${all.length} matches · ${all.filter((m) => m.status === "finished").length} played`}>
        <Link href="/admin/matches/generate" className="btn-ghost">⚡ Generate fixtures</Link>
        {!hasKnockouts && <ActionButton action={createKnockouts.bind(null, season.id)} confirm="Create semi-finals from the current table, plus a final?">Create knockouts</ActionButton>}
        {hasKnockouts && knockoutsTbd && (
          <ActionButton action={createKnockouts.bind(null, season.id)} confirm="Fill the semi-finals from the current table (A1 v B2, A2 v B1) and the final from the semi-final winners?">
            Fill knockout teams
          </ActionButton>
        )}
        <Link href="/admin/matches/new" className="btn-gold">+ New match</Link>
      </AdminHeader>
      <ScheduleSync />
      <div className="mb-6 inline-flex flex-wrap rounded-xl border border-line bg-surface p-1">
        {[["all", "All"], ["open", "Upcoming"], ["noref", "Needs referee"], ["results", "Results"]].map(([k, l]) => (
          <Link key={k} href={`/admin/matches?filter=${k}`} className={cn("rounded-lg px-4 py-1.5 text-sm font-medium", filter === k ? "bg-gold text-ink" : "text-muted hover:text-fg")}>{l}</Link>
        ))}
      </div>
      <div className="space-y-6">
        {[...byDay.entries()].map(([k, ms]) => (
          <section key={k}>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{k === "tbc" ? "Date TBC" : dayLabel(k)}</h2>
            <div className="card divide-y divide-line">
              {ms.map((m) => (
                <Link key={m.id} href={`/admin/matches/${m.id}`} className="grid grid-cols-[70px_1fr_auto] items-center gap-3 px-4 py-3 hover:bg-surface-2 md:grid-cols-[80px_1fr_140px_120px_110px]">
                  <span className="font-display text-lg text-gold">{kickoffTime(m)}</span>
                  <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                    <TeamBadge team={m.homeTeam} size={20} />
                    <span className="truncate">{m.homeTeam?.name ?? m.homeLabel ?? "TBD"}</span>
                    <span className="px-1 font-display text-base text-muted">{m.status === "scheduled" ? "v" : `${m.homeScore}–${m.awayScore}`}</span>
                    <span className="truncate">{m.awayTeam?.name ?? m.awayLabel ?? "TBD"}</span>
                    <TeamBadge team={m.awayTeam} size={20} />
                  </span>
                  <span className="hidden text-xs text-muted md:block">{m.stage === "group" && m.groupName ? `Group ${m.groupName}` : STAGE_LABEL[m.stage]}{m.field ? ` · ${m.field}` : ""}</span>
                  <span className={cn("hidden text-xs md:block", m.refereeId ? "text-muted" : "text-amber-300")}>{refs.find((r) => r.id === m.refereeId)?.name ?? "No referee"}</span>
                  <span className={cn("pill justify-self-end", m.status === "finished" ? "bg-surface-3 text-muted" : m.status === "live" || m.status === "halftime" ? "bg-live/15 text-live" : m.status === "scheduled" ? "bg-gold/10 text-gold" : "bg-amber-500/15 text-amber-300")}>{m.forfeitBy ? "Forfeit" : STATUS_LABEL[m.status]}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
        {list.length === 0 && <div className="card py-14 text-center text-muted">No matches here.</div>}
      </div>
    </div>
  );
}
