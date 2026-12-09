"use client";

import { useActionState, useState } from "react";
import { syncOfficialSchedule, type SyncState } from "@/app/admin/schedule-actions";
import { safely } from "@/lib/net";
import { cn } from "@/lib/utils";

/** Admin → Schedule: compare with the official schedule, then fix everything in one go. */
export function ScheduleSync() {
  const [state, action, pending] = useActionState(async (prev: SyncState, fd: FormData) => (await safely(() => syncOfficialSchedule(prev, fd))) as SyncState, null);
  const [removeExtras, setRemoveExtras] = useState(false);
  const r = state && !("error" in state && state.error) ? (state as Exclude<SyncState, null | { error: string }>) : null;
  const todo = r ? r.diffs.filter((d) => d.kind !== "played").length : 0;

  return (
    <div className="card mb-6 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <p className="font-semibold">Official schedule</p>
          <p className="mt-1 text-sm text-muted">
            Checks every game against the official 28-game schedule (teams, date, time, field and type) and fixes the ones that don't match. Played games are never
            changed, and referees stay with their time slot.
          </p>
        </div>
        <form action={action} className="flex flex-wrap items-center gap-2">
          <button name="intent" value="check" className="btn-ghost" disabled={pending}>
            {pending ? "Checking…" : "Check against official schedule"}
          </button>
          {r && !r.applied && (todo > 0 || (removeExtras && r.extras.length > 0)) && (
            <>
              <input type="hidden" name="removeExtras" value={removeExtras ? "on" : ""} />
              <button name="intent" value="apply" className="btn-gold" disabled={pending}>
                Fix {todo} game{todo === 1 ? "" : "s"}
                {removeExtras && r.extras.length ? ` + remove ${r.extras.length}` : ""}
              </button>
            </>
          )}
        </form>
      </div>

      {state && "error" in state && state.error && <p className="mt-4 rounded-xl border border-live/40 bg-live/10 px-4 py-3 text-sm text-red-300">{state.error}</p>}

      {r && (
        <div className="mt-4 space-y-3">
          {r.applied ? (
            <p className="rounded-xl border border-win/40 bg-win/10 px-4 py-3 text-sm text-green-300">
              <b>Done.</b> The schedule now matches the official one.{r.refsCleared ? ` ${r.refsCleared} captain-referee${r.refsCleared === 1 ? " was" : "s were"} taken off their own team's game; give those games another referee in Admin → Referees.` : ""}
            </p>
          ) : !r.diffs.length && !r.extras.length ? (
            <p className="rounded-xl border border-win/40 bg-win/10 px-4 py-3 text-sm text-green-300">
              <b>All good.</b> Every game matches the official schedule.
            </p>
          ) : (
            <p className="text-sm text-muted">{todo ? `${todo} game${todo === 1 ? "" : "s"} to fix. Nothing has changed yet.` : "Nothing to fix in the official games."}</p>
          )}
          {r.diffs.length > 0 && (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {r.diffs.map((d) => (
                <li key={d.no} className="px-4 py-2.5 text-sm">
                  <p className={cn("font-semibold", d.kind === "played" && "text-muted")}>{d.label}</p>
                  {d.changes.map((c) => (
                    <p key={c} className={cn("text-xs", d.kind === "played" ? "text-subtle" : "text-gold-2")}>
                      {c}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          )}
          {r.extras.length > 0 && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm">
              <p className="font-semibold text-amber-200">Not on the official schedule ({r.extras.length})</p>
              <ul className="mt-1 space-y-0.5 text-amber-100/80">
                {r.extras.map((x) => (
                  <li key={x.id}>{x.label}</li>
                ))}
              </ul>
              {!r.applied && (
                <label className="mt-3 flex items-center gap-2 text-amber-100">
                  <input type="checkbox" className="accent-gold" checked={removeExtras} onChange={(e) => setRemoveExtras(e.target.checked)} />
                  Remove these too (only games that haven't been played)
                </label>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
