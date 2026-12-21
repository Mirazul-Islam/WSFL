import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { deductions } from "@/db/schema";
import { addDeduction, deleteDeduction, setPlayerStatus } from "@/app/admin/actions";
import { ActionButton, ActionForm, Field, Submit } from "@/components/forms";
import { CardIcon } from "@/components/icons";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { getActiveSeason, getPlayerStats, getRosters, getTeams } from "@/lib/queries";
import { formatFull } from "@/lib/time";

export const metadata = { title: "Discipline" };

export default async function Discipline() {
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="Discipline" />;
  const [teamList, deds, stats] = await Promise.all([
    getTeams(season.id),
    db.query.deductions.findMany({ where: eq(deductions.seasonId, season.id), with: { team: true }, orderBy: desc(deductions.createdAt) }),
    getPlayerStats(season.id),
  ]);
  const roster = await getRosters(teamList.map((t) => t.id));
  const flagged = roster.filter((p) => p.status !== "active");
  const team = (id: number) => teamList.find((t) => t.id === id);

  return (
    <div className="space-y-6">
      <AdminHeader title="Discipline" sub="Points adjustments, suspensions and bans" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Add or take away points" description="Changes a team's total in the table. The team page shows the reason.">
          <ActionForm action={addDeduction} resetOnSuccess className="grid gap-4 sm:grid-cols-2">
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-sm font-medium">What do you want to do?</legend>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm has-[:checked]:border-loss/60 has-[:checked]:bg-loss/10">
                  <input type="radio" name="kind" value="deduct" defaultChecked /> Take points away
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm has-[:checked]:border-win/60 has-[:checked]:bg-win/10">
                  <input type="radio" name="kind" value="bonus" /> Add extra points
                </label>
              </div>
            </fieldset>
            <Field label="Team">
              <select className="input" name="teamId" required>
                <option value="">Select…</option>
                {teamList.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
            <Field label="Points">
              <input className="input" type="number" name="points" min={1} max={30} defaultValue={3} required />
            </Field>
            <Field label="Reason" className="sm:col-span-2">
              <input className="input" name="reason" list="reasons" required placeholder="e.g. Arrived 10 minutes late, or Fair play award" />
              <datalist id="reasons">
                <option value="Arrived 10 minutes late" />
                <option value="Missed match (no-show)" />
                <option value="More than eight players on the field" />
                <option value="Fewer than six players to start" />
                <option value="Misconduct" />
                <option value="Fair play award" />
                <option value="Points restored after appeal" />
              </datalist>
            </Field>
            <div className="sm:col-span-2"><Submit>Apply</Submit></div>
          </ActionForm>
          <p className="mt-4 text-xs text-subtle">Handbook guide: late 10 min → −3 · no-show → −3 (plus 3–0) · 9+ players on field → −3.</p>
        </Panel>
        <Panel title={`Points adjustments (${deds.length})`}>
          <ul className="divide-y divide-line">
            {deds.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-2.5 text-sm">
                <TeamBadge team={d.team} size={22} />
                <span className="flex-1"><span className="font-semibold">{d.team.name}</span> <span className="text-muted">· {d.reason}</span><span className="block text-xs text-subtle">{formatFull(d.createdAt)}</span></span>
                <span className={d.points < 0 ? "font-display text-xl text-green-300" : "font-display text-xl text-red-300"}>{d.points < 0 ? `+${-d.points}` : `−${d.points}`}</span>
                <ActionButton action={deleteDeduction.bind(null, d.id)} confirm="Remove this points adjustment?" variant="danger" className="btn-sm">✕</ActionButton>
              </li>
            ))}
            {deds.length === 0 && <li className="py-6 text-center text-sm text-muted">No points adjustments this season.</li>}
          </ul>
        </Panel>
      </div>
      <Panel title={`Suspended & banned players (${flagged.length})`}>
        <ul className="divide-y divide-line">
          {flagged.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <TeamBadge team={team(p.teamId)} size={22} />
              <Link href={`/admin/players/${p.id}`} className="font-semibold hover:text-gold">{p.firstName} {p.lastName}</Link>
              <span className={`pill ${p.status === "banned" ? "bg-loss/15 text-red-300" : "bg-amber-500/15 text-amber-300"}`}>{p.status}</span>
              <span className="flex-1 text-muted">{p.statusNote}</span>
              <ActionButton action={setPlayerStatus.bind(null, p.id, "active")} className="btn-sm">Reinstate</ActionButton>
            </li>
          ))}
          {flagged.length === 0 && <li className="py-6 text-center text-sm text-muted">Nobody is suspended.</li>}
        </ul>
      </Panel>
      <Panel title="Cards this season">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {stats.discipline.map((s) => (
            <li key={s.playerId} className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2 text-sm">
              <TeamBadge team={s.team} size={18} />
              <span className="flex-1 truncate">{s.name}</span>
              <span className="flex items-center gap-1"><CardIcon color="yellow" />{s.yellows}</span>
              <span className="flex items-center gap-1"><CardIcon color="red" />{s.reds}</span>
            </li>
          ))}
          {stats.discipline.length === 0 && <li className="text-sm text-muted">No cards yet.</li>}
        </ul>
      </Panel>
    </div>
  );
}
