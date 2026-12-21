import type { Group, Match, Player, Team } from "@/db/schema";
import { toLocalInput } from "@/lib/time";
import { saveMatch, savePlayer, saveTeam } from "@/app/admin/actions";
import { ActionForm, Field, Submit } from "./forms";
import { ImageInput } from "./image-input";

export function TeamForm({ team, groups, seasonId }: { team?: Team; groups: Group[]; seasonId: number }) {
  return (
    <ActionForm action={saveTeam} className="grid gap-4 sm:grid-cols-2">
      {team && <input type="hidden" name="id" value={team.id} />}
      <input type="hidden" name="seasonId" value={seasonId} />
      <Field label="Team name"><input className="input" name="name" defaultValue={team?.name} required /></Field>
      <Field label="Short name (3–4 letters)" hint="Used on the scoreboard and crest."><input className="input uppercase" name="shortName" maxLength={4} defaultValue={team?.shortName} /></Field>
      <Field label="Group">
        <select className="input" name="groupId" defaultValue={team?.groupId ?? ""}>
          <option value="">— Not drawn yet —</option>
          {groups.map((g) => <option key={g.id} value={g.id}>Group {g.name}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Primary colour"><input className="input" type="color" name="primaryColor" defaultValue={team?.primaryColor ?? "#FFC21A"} /></Field>
        <Field label="Secondary colour"><input className="input" type="color" name="secondaryColor" defaultValue={team?.secondaryColor ?? "#0B0B0E"} /></Field>
      </div>
      <Field label="Captain"><input className="input" name="captainName" defaultValue={team?.captainName ?? ""} /></Field>
      <Field label="Amount paid ($)"><input className="input" type="number" min={0} name="amountPaid" defaultValue={team?.amountPaid ?? 0} /></Field>
      <Field label="Contact email"><input className="input" type="email" name="contactEmail" defaultValue={team?.contactEmail ?? ""} /></Field>
      <Field label="Contact phone"><input className="input" name="contactPhone" defaultValue={team?.contactPhone ?? ""} /></Field>
      <ImageInput name="logo" label="Team logo (optional)" initial={team?.logo} edit="logo" color={team?.primaryColor ?? undefined} teamName={team?.name} />
      <Field label="Internal notes"><textarea className="input min-h-[42px]" name="notes" rows={2} defaultValue={team?.notes ?? ""} /></Field>
      <div className="sm:col-span-2"><Submit>{team ? "Save team" : "Create team"}</Submit></div>
    </ActionForm>
  );
}

export function PlayerForm({ player, teamId, compact = false }: { player?: Player; teamId: number; compact?: boolean }) {
  return (
    <ActionForm action={savePlayer} resetOnSuccess={!player} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {player && <input type="hidden" name="id" value={player.id} />}
      <input type="hidden" name="teamId" value={teamId} />
      <Field label="First name"><input className="input" name="firstName" defaultValue={player?.firstName} required /></Field>
      <Field label="Last name"><input className="input" name="lastName" defaultValue={player?.lastName} required /></Field>
      <Field label="Jersey #"><input className="input" type="number" min={0} max={99} name="jerseyNumber" defaultValue={player?.jerseyNumber ?? ""} required /></Field>
      <Field label="Position">
        <select className="input" name="position" defaultValue={player?.position ?? ""}>
          <option value="">—</option><option value="GK">Goalkeeper</option><option value="DEF">Defender</option><option value="MID">Midfielder</option><option value="FWD">Forward</option>
        </select>
      </Field>
      {!compact && (
        <>
          <Field label="Date of birth"><input className="input" type="date" name="dateOfBirth" defaultValue={player?.dateOfBirth ?? ""} /></Field>
          <Field label="Email"><input className="input" type="email" name="email" defaultValue={player?.email ?? ""} /></Field>
          <Field label="Phone"><input className="input" name="phone" defaultValue={player?.phone ?? ""} /></Field>
          <Field label="Status">
            <select className="input" name="status" defaultValue={player?.status ?? "active"}>
              <option value="active">Active</option><option value="suspended">Suspended</option><option value="banned">Banned</option>
            </select>
          </Field>
          <Field label="Status note" className="sm:col-span-2" hint="e.g. 'Suspended 2 matches — red card vs Rovers'"><input className="input" name="statusNote" defaultValue={player?.statusNote ?? ""} /></Field>
          <ImageInput name="photo" initial={player?.photo} round edit="photo" />
        </>
      )}
      <label className="flex items-center gap-2 self-end pb-2.5 text-sm">
        <input type="checkbox" name="isCaptain" defaultChecked={player?.isCaptain} className="size-4 accent-[#FFC21A]" /> Captain
      </label>
      {compact && <input type="hidden" name="status" value="active" />}
      <div className="sm:col-span-2 lg:col-span-4"><Submit>{player ? "Save player" : "Add player"}</Submit></div>
    </ActionForm>
  );
}

export function MatchForm({
  match, seasonId, teams, groups, referees,
}: {
  match?: Match;
  seasonId: number;
  teams: Team[];
  groups: Group[];
  referees: { id: number; name: string }[];
}) {
  const homeName = teams.find((t) => t.id === match?.homeTeamId)?.name ?? match?.homeLabel ?? "Home";
  const awayName = teams.find((t) => t.id === match?.awayTeamId)?.name ?? match?.awayLabel ?? "Away";
  return (
    <ActionForm action={saveMatch} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {match && <input type="hidden" name="id" value={match.id} />}
      <input type="hidden" name="seasonId" value={seasonId} />

      <FormSection title="Teams" first />
      <Field label="Home team">
        <select className="input" name="homeTeamId" defaultValue={match?.homeTeamId ?? ""}>
          <option value="">TBD</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Field>
      <Field label="Away team">
        <select className="input" name="awayTeamId" defaultValue={match?.awayTeamId ?? ""}>
          <option value="">TBD</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Field>
      <div className="hidden lg:block" />
      <Field label="Home placeholder" hint="Shown while the team is TBD, e.g. 'Winner SF1'."><input className="input" name="homeLabel" defaultValue={match?.homeLabel ?? ""} /></Field>
      <Field label="Away placeholder"><input className="input" name="awayLabel" defaultValue={match?.awayLabel ?? ""} /></Field>

      <FormSection title="When & where" />
      <Field label="Kick-off (Halifax time)">
        <input className="input" type="datetime-local" name="kickoffAt" defaultValue={toLocalInput(match?.kickoffAt)} step={900} />
        <span className="mt-1.5 flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" name="timeTbc" defaultChecked={match?.timeTbc} className="size-3.5 accent-[#FFC21A]" /> Time to be confirmed (show date only)
        </span>
      </Field>
      <Field label="Field / pitch"><input className="input" name="field" placeholder="e.g. Field 4" defaultValue={match?.field ?? ""} /></Field>
      <Field label="Half length (min)"><input className="input" type="number" min={5} max={60} name="halfLength" defaultValue={match?.halfLength ?? 25} /></Field>

      <FormSection title="Competition & officials" />
      <Field label="Stage">
        <select className="input" name="stage" defaultValue={match?.stage ?? "group"}>
          <option value="group">Group stage</option><option value="crossover">Crossover (1 pt for a win)</option><option value="semi">Semi-final</option><option value="final">Final</option>
          <option value="third">3rd place</option><option value="quarter">Quarter-final</option><option value="friendly">Qualifier friendly</option>
        </select>
      </Field>
      <Field label="Group" hint="Auto-filled from the home team if empty.">
        <select className="input" name="groupId" defaultValue={match?.groupId ?? ""}>
          <option value="">—</option>
          {groups.map((g) => <option key={g.id} value={g.id}>Group {g.name}</option>)}
        </select>
      </Field>
      <Field label="Referee">
        <select className="input" name="refereeId" defaultValue={match?.refereeId ?? ""}>
          <option value="">— Unassigned —</option>
          {referees.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </Field>
      <Field label="Status">
        <select className="input" name="status" defaultValue={match?.status ?? "scheduled"}>
          <option value="scheduled">Scheduled</option><option value="live">Live</option><option value="halftime">Half-time</option>
          <option value="finished">Finished</option><option value="postponed">Postponed</option><option value="cancelled">Cancelled</option>
        </select>
      </Field>

      {match && (
        <>
          <FormSection
            title="Result"
            hint="Worked out from the goals below. To change the score, add, edit or delete goals in “Goals & cards”; type a score here only if there are no goal records."
          />
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-3">
            <Field label={`${homeName} goals`}><input className="input" type="number" min={0} name="homeScore" defaultValue={match.homeScore} /></Field>
            <Field label={`${awayName} goals`}><input className="input" type="number" min={0} name="awayScore" defaultValue={match.awayScore} /></Field>
          </div>
          <FormSection title="Penalty shoot-out" hint="Knockout games that end level only. Leave both empty if there was no shoot-out." />
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-3">
            <Field label={`${homeName} penalties scored`}><input className="input" type="number" min={0} name="homePens" defaultValue={match.homePens ?? ""} /></Field>
            <Field label={`${awayName} penalties scored`}><input className="input" type="number" min={0} name="awayPens" defaultValue={match.awayPens ?? ""} /></Field>
          </div>
        </>
      )}
      <Field label="Notes" className="sm:col-span-2 lg:col-span-3"><textarea className="input" rows={2} name="notes" defaultValue={match?.notes ?? ""} /></Field>
      <div className="flex justify-end border-t border-line pt-4 sm:col-span-2 lg:col-span-3"><Submit>{match ? "Save match" : "Create match"}</Submit></div>
    </ActionForm>
  );
}

/** A small heading that splits a long form into sections. */
function FormSection({ title, hint, first }: { title: string; hint?: string; first?: boolean }) {
  return (
    <div className={first ? "sm:col-span-2 lg:col-span-3" : "mt-1 border-t border-line pt-4 sm:col-span-2 lg:col-span-3"}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">{title}</p>
      {hint && <p className="mt-0.5 text-xs text-subtle">{hint}</p>}
    </div>
  );
}
