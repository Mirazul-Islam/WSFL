import { saveEventAdmin } from "@/app/admin/actions";
import type { EventType } from "@/db/schema";
import { ActionForm, Field, Submit } from "@/components/forms";

type P = { id: number; firstName: string; lastName: string; jerseyNumber: number | null };
export type EventFormEvent = { id: number; type: EventType; teamId: number; playerId: number | null; minute: number | null };

export const EVENT_LABEL: Record<EventType, string> = {
  goal: "Goal",
  penalty_goal: "Penalty goal",
  own_goal: "Own goal",
  yellow: "Yellow card",
  red: "Red card",
};

const name = (p: P) => `${p.jerseyNumber != null ? `#${p.jerseyNumber} ` : ""}${p.firstName} ${p.lastName}`;

/** Add a goal/card to a match, or correct an existing one. The team follows the player when one is picked. */
export function AdminEventForm({
  matchId,
  homeTeamId,
  home,
  away,
  homePlayers,
  awayPlayers,
  event,
}: {
  matchId: number;
  homeTeamId: number | null;
  home: string;
  away: string;
  homePlayers: P[];
  awayPlayers: P[];
  event?: EventFormEvent;
}) {
  // The team the player plays for: an own goal is credited to the other side.
  const side = event ? ((event.type === "own_goal" ? event.teamId !== homeTeamId : event.teamId === homeTeamId) ? "home" : "away") : "";
  return (
    <ActionForm action={saveEventAdmin.bind(null, matchId, event?.id ?? null)} resetOnSuccess={!event} className="grid gap-3 sm:grid-cols-2">
      <Field label="What happened">
        <select className="input" name="type" required defaultValue={event?.type ?? ""}>
          <option value="" disabled>Choose…</option>
          {(Object.keys(EVENT_LABEL) as EventType[]).map((t) => (
            <option key={t} value={t}>{EVENT_LABEL[t]}</option>
          ))}
        </select>
      </Field>
      <Field label="Team (of the player)">
        <select className="input" name="side" defaultValue={side}>
          <option value="" disabled>Choose…</option>
          <option value="home">{home}</option>
          <option value="away">{away}</option>
        </select>
      </Field>
      <Field label="Player" hint="Leave as unknown if you're not sure. Picking a player also sets the team.">
        <select className="input" name="playerId" defaultValue={event?.playerId ?? ""}>
          <option value="">Unknown player</option>
          <optgroup label={home}>
            {homePlayers.map((p) => <option key={p.id} value={p.id}>{name(p)}</option>)}
          </optgroup>
          <optgroup label={away}>
            {awayPlayers.map((p) => <option key={p.id} value={p.id}>{name(p)}</option>)}
          </optgroup>
        </select>
      </Field>
      <Field label="Minute" hint="Leave empty if unknown.">
        <input className="input" type="number" name="minute" min={0} max={130} inputMode="numeric" defaultValue={event?.minute ?? ""} />
      </Field>
      <div className="sm:col-span-2">
        <Submit pendingText="Saving…">{event ? "Save changes" : "Add to match"}</Submit>
      </div>
    </ActionForm>
  );
}
