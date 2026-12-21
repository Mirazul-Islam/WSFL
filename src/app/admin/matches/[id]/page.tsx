import { and, eq, ilike, inArray, or } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { deductions, users } from "@/db/schema";
import { clearForfeit, deleteEventAdmin, deleteMatch, recordForfeit } from "@/app/admin/actions";
import { MatchForm } from "@/components/admin-forms";
import { ActionButton, ActionForm, Field, Submit } from "@/components/forms";
import { CardIcon } from "@/components/icons";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { AdminEventForm, EVENT_LABEL } from "@/components/admin-event-form";
import { getGroups, getMatchDetail, getRosters, getTeams } from "@/lib/queries";

export const metadata = { title: "Match" };

export default async function AdminMatch({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const m = await getMatchDetail(id);
  if (!m) notFound();
  const [teamList, groupList, refs, forfeitDeds, roster] = await Promise.all([
    getTeams(m.seasonId),
    getGroups(m.seasonId),
    db.query.users.findMany({ where: or(inArray(users.role, ["referee", "admin"]), eq(users.canReferee, true)), columns: { id: true, name: true, active: true } }),
    db.query.deductions.findMany({
      where: and(eq(deductions.matchId, m.id), or(ilike(deductions.reason, "%no-show%"), ilike(deductions.reason, "%no show%"), ilike(deductions.reason, "%missed match%"), ilike(deductions.reason, "%forfeit%"))),
    }),
    getRosters([m.homeTeamId, m.awayTeamId].filter((t): t is number => !!t)),
  ]);
  const squad = (teamId: number | null) =>
    roster
      .filter((p) => p.teamId === teamId && p.status !== "banned")
      .sort((a, b) => (a.jerseyNumber ?? 999) - (b.jerseyNumber ?? 999) || a.lastName.localeCompare(b.lastName));
  const homePlayers = squad(m.homeTeamId), awayPlayers = squad(m.awayTeamId);
  const canEditEvents = !!(m.homeTeamId && m.awayTeamId);
  const home = m.homeTeam?.name ?? m.homeLabel ?? "Home";
  const away = m.awayTeam?.name ?? m.awayLabel ?? "Away";

  return (
    <div className="space-y-6">
      <AdminHeader title={`${home} v ${away}`} sub={m.status === "scheduled" ? "Not started" : `${m.homeScore}–${m.awayScore} · ${m.status}`}>
        <Link href={`/referee/matches/${m.id}`} className="btn-gold">Open live console</Link>
        <Link href={`/matches/${m.id}`} className="btn-ghost" target="_blank">Public page ↗</Link>
        <a href="#forfeit" className="btn-ghost">No-show / forfeit ↓</a>
      </AdminHeader>
      {m.forfeitBy && (
        <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          {m.forfeitBy === "both" ? "Recorded as a forfeit by both teams: 0–0, no points for either." : `Recorded as a forfeit by ${m.forfeitBy === "home" ? home : away}: 3–0 to ${m.forfeitBy === "home" ? away : home}.`}
          {forfeitDeds.length > 0 && ` Deduction: −${forfeitDeds[0].points} pts${forfeitDeds.length > 1 ? " each" : ""}.`}
        </p>
      )}

      <Panel title="Match details">
        <MatchForm match={m} seasonId={m.seasonId} teams={teamList} groups={groupList} referees={refs.filter((r) => r.active || r.id === m.refereeId)} />
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title={`Goals & cards (${m.events.length})`}
          description="Fix anything the referee got wrong: the score updates by itself. A red card suspends the player; deleting it lifts the suspension."
        >
          <ul className="-mt-2 divide-y divide-line">
            {m.events.map((e) => (
              <li key={e.id} className="py-2.5 text-sm">
                <div className="flex items-center gap-3">
                  <span className="w-10 shrink-0 font-display text-gold">{e.minute != null ? `${e.minute}'` : "?"}</span>
                  {e.type === "yellow" ? <CardIcon color="yellow" /> : e.type === "red" ? <CardIcon color="red" /> : <span>⚽</span>}
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{e.player ? `${e.player.firstName} ${e.player.lastName}` : "Unknown player"}</span>
                    <span className="block text-xs text-muted">
                      {EVENT_LABEL[e.type]} · counts for {e.teamId === m.homeTeamId ? home : away}
                    </span>
                  </span>
                  <ActionButton action={deleteEventAdmin.bind(null, e.id)} confirm="Delete this event?" variant="danger" className="btn-sm">✕</ActionButton>
                </div>
                {canEditEvents && (
                  <details className="group ml-13 mt-1">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-gold hover:text-gold-2">
                      <span className="group-open:hidden">Edit</span>
                      <span className="hidden group-open:inline">Close</span>
                    </summary>
                    <div className="mt-2 rounded-xl border border-line bg-surface-2/50 p-3">
                      <AdminEventForm matchId={m.id} homeTeamId={m.homeTeamId} home={home} away={away} homePlayers={homePlayers} awayPlayers={awayPlayers} event={e} />
                    </div>
                  </details>
                )}
              </li>
            ))}
            {m.events.length === 0 && <li className="py-6 text-center text-sm text-muted">No goals or cards yet.</li>}
          </ul>
          {canEditEvents ? (
            <details className="mt-4 rounded-xl border border-line" open={m.events.length === 0 && m.status === "finished"}>
              <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-gold hover:text-gold-2">+ Add a goal or card</summary>
              <div className="border-t border-line p-4">
                <AdminEventForm matchId={m.id} homeTeamId={m.homeTeamId} home={home} away={away} homePlayers={homePlayers} awayPlayers={awayPlayers} />
              </div>
            </details>
          ) : (
            <p className="mt-4 text-xs text-subtle">Set both teams before adding goals or cards.</p>
          )}
        </Panel>
        <Panel title="No-show / forfeit">
          <span id="forfeit" className="block scroll-mt-24" />
          <p className="mb-4 text-sm text-muted">
            Handbook: a team that doesn&apos;t show up loses 3–0 and gets a 3-point deduction. If neither team shows up, it&apos;s 0–0, a loss for both and no points
            (the deduction applies to both). Forfeit goals don&apos;t count toward player stats. Applying again replaces the earlier forfeit, so points are never taken twice.
          </p>
          {forfeitDeds.length > 0 && (
            <ul className="mb-4 space-y-1 text-sm">
              {forfeitDeds.map((d) => (
                <li key={d.id} className="text-red-300">
                  −{d.points} pts · {d.teamId === m.homeTeamId ? home : d.teamId === m.awayTeamId ? away : "Team"} · {d.reason}
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={recordForfeit.bind(null, m.id)} className="grid gap-4 sm:grid-cols-2">
            <Field label="Team that didn't show up">
              <select className="input" name="side" required defaultValue={m.forfeitBy ?? ""}>
                <option value="" disabled>Choose a team…</option>
                <option value="home">{home}</option>
                <option value="away">{away}</option>
                <option value="both">Both teams (neither showed up)</option>
              </select>
            </Field>
            <Field label="Points to deduct"><input className="input" type="number" name="deduct" min={0} defaultValue={forfeitDeds[0]?.points ?? 3} /></Field>
            <Field label="Reason" className="sm:col-span-2"><input className="input" name="reason" defaultValue={forfeitDeds[0]?.reason ?? "Missed match (no-show)"} /></Field>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <Submit pendingText="Saving…">{m.forfeitBy ? "Update forfeit" : "Record forfeit"}</Submit>
            </div>
          </ActionForm>
          {m.forfeitBy && (
            <div className="mt-4 border-t border-line pt-4">
              <ActionButton action={clearForfeit.bind(null, m.id)} variant="ghost" className="btn-sm">Remove forfeit (back to the recorded score)</ActionButton>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Danger zone">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Deleting a match also deletes its goals and cards.</p>
          <ActionButton action={deleteMatch.bind(null, m.id)} confirm="Delete this match permanently?" variant="danger">Delete match</ActionButton>
        </div>
      </Panel>
    </div>
  );
}
