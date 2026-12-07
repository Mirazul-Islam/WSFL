import { generateFixtures } from "@/app/admin/actions";
import { ActionForm, Field, Submit } from "@/components/forms";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { getActiveSeason, getGroups, getTeams } from "@/lib/queries";

export const metadata = { title: "Generate fixtures" };

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SLOTS = [["20:00", "8 PM"], ["21:00", "9 PM"], ["22:00", "10 PM"], ["23:00", "11 PM"], ["24:00", "Midnight"]];

export default async function Generate() {
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="Generate fixtures" sub="Create a season first." />;
  const [teamList, groupList] = await Promise.all([getTeams(season.id), getGroups(season.id)]);
  return (
    <div className="max-w-4xl space-y-6">
      <AdminHeader title="Generate fixtures" sub="Round-robin within each group, spread over your match nights. A team never plays twice in one night." />
      <div className="grid gap-4 sm:grid-cols-2">
        {groupList.map((g) => {
          const ts = teamList.filter((t) => t.groupId === g.id);
          return (
            <div key={g.id} className="card p-4">
              <p className="mb-2 font-semibold">Group {g.name} <span className="text-sm font-normal text-muted">· {ts.length} teams · {(ts.length * (ts.length - 1)) / 2} matches</span></p>
              <div className="flex flex-wrap gap-2">
                {ts.map((t) => <span key={t.id} className="pill bg-surface-3 normal-case tracking-normal text-fg"><TeamBadge team={t} size={14} />{t.name}</span>)}
                {ts.length === 0 && <span className="text-xs text-subtle">No teams assigned — set groups on each team.</span>}
              </div>
            </div>
          );
        })}
      </div>
      <Panel>
        <ActionForm action={generateFixtures} className="space-y-5" confirm="Generate fixtures now?">
          <input type="hidden" name="seasonId" value={season.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First match night"><input className="input" type="date" name="startDate" defaultValue={season.startsOn ?? ""} required /></Field>
            <Field label="Field / pitch (optional)"><input className="input" name="field" placeholder="e.g. Field 4" /></Field>
          </div>
          <div>
            <span className="label">Match nights</span>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d, i) => (
                <label key={d} className="cursor-pointer">
                  <input type="checkbox" name="weekdays" value={i} defaultChecked={i === 2} className="peer sr-only" />
                  <span className="pill border border-line-2 px-3 py-1.5 text-muted peer-checked:border-gold peer-checked:bg-gold peer-checked:text-ink">{d}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Kick-off times</span>
            <div className="flex flex-wrap gap-2">
              {SLOTS.map(([v, l]) => (
                <label key={v} className="cursor-pointer">
                  <input type="checkbox" name="slots" value={v} defaultChecked={v !== "24:00"} className="peer sr-only" />
                  <span className="pill border border-line-2 px-3 py-1.5 text-muted peer-checked:border-gold peer-checked:bg-gold peer-checked:text-ink">{l}</span>
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" name="replace" className="size-4 accent-[#FFC21A]" /> Delete existing unplayed group-stage fixtures first
          </label>
          <Submit pendingText="Generating…">Generate fixtures</Submit>
        </ActionForm>
      </Panel>
    </div>
  );
}
