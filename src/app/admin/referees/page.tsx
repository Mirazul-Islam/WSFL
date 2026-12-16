import { eq, or } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { users } from "@/db/schema";
import { setRefereePhoto } from "@/app/admin/referees/actions";
import { ActionForm, Submit } from "@/components/forms";
import { ImageInput } from "@/components/image-input";
import { RefereeImport } from "@/components/referee-import";
import { ResetPassword } from "@/components/reset-password";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { mailReady } from "@/lib/mail";
import { getActiveSeason, getMatches } from "@/lib/queries";
import { dayLabel, formatTime, matchdayKey } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = { title: "Referees" };

export default async function RefereesPage() {
  const season = await getActiveSeason();
  const refs = await db.query.users.findMany({ where: or(eq(users.role, "referee"), eq(users.canReferee, true)) });
  const names = new Map((await db.query.users.findMany({ columns: { id: true, name: true } })).map((u) => [u.id, u.name]));
  const upcoming = (season ? await getMatches(season.id) : []).filter((m) => m.kickoffAt && m.status !== "finished" && m.kickoffAt.getTime() > Date.now() - 3 * 3600e3);
  const days = new Map<string, typeof upcoming>();
  for (const m of upcoming) {
    const k = matchdayKey(m.kickoffAt!);
    days.set(k, [...(days.get(k) ?? []), m]);
  }
  const unassigned = upcoming.filter((m) => !m.refereeId).length;
  const count = (id: number) => upcoming.filter((m) => m.refereeId === id).length;

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Referees"
        sub={upcoming.length ? `${upcoming.length - unassigned} of ${upcoming.length} upcoming games have a referee.` : "No upcoming games yet."}
      />

      <Panel title="Add referees and give them games">
        <RefereeImport mailOn={mailReady()} />
      </Panel>

      <Panel title={`Referee accounts (${refs.length})`}>
        {refs.length ? (
          <ul className="-m-5 divide-y divide-line">
            {refs.map((r) => (
              <li key={r.id} className="px-5 py-4">
                <div className="flex items-center gap-3">
                  {r.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.photo} alt="" className="size-12 shrink-0 rounded-full object-cover ring-1 ring-line" />
                  ) : (
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-3 text-base font-bold">{r.name[0]}</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold leading-tight">
                      <span className="break-words">{r.name}</span>
                      {r.role === "team" && <span className="rounded-md bg-sky-400/15 px-1.5 py-0.5 text-[11px] font-medium text-sky-300">also captain</span>}
                      {!r.active && <span className="rounded-md bg-live/15 px-1.5 py-0.5 text-[11px] font-medium text-red-300">inactive</span>}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted">{r.email}</p>
                    <p className="mt-0.5 text-xs text-subtle">
                      {count(r.id)} upcoming game{count(r.id) === 1 ? "" : "s"}
                      {r.lastLoginAt ? "" : <span className="text-amber-300"> · hasn&apos;t logged in yet</span>}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 sm:pl-15">
                  <ResetPassword id={r.id} compact />
                  <details className="group open:w-full">
                    <summary className="btn-ghost btn-sm cursor-pointer list-none">{r.photo ? "Change photo" : "Add photo"}</summary>
                    <ActionForm action={setRefereePhoto.bind(null, r.id)} className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface-2/50 p-3">
                      <ImageInput name="photo" label={`Photo of ${r.name}`} initial={r.photo} round edit="photo" />
                      <Submit className="btn-sm">Save photo</Submit>
                    </ActionForm>
                  </details>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No referees yet. Paste them above.</p>
        )}
      </Panel>

      <Panel title={`Upcoming games${unassigned ? ` · ${unassigned} without a referee` : ""}`}>
        {days.size ? (
          <div className="-m-5 divide-y divide-line">
            {[...days].map(([day, ms]) => (
              <div key={day} className="px-5 py-3">
                <p className="eyebrow mb-2">{dayLabel(day)}</p>
                <ul className="space-y-1.5">
                  {ms.map((m) => (
                    <li key={m.id}>
                      <Link href={`/admin/matches/${m.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg px-2 py-1 text-sm hover:bg-surface-2">
                        <span className="w-20 shrink-0 whitespace-nowrap tabular-nums text-muted">{formatTime(m.kickoffAt)}</span>
                        <span className="min-w-0 flex-1 basis-40">
                          {m.homeTeam?.name ?? m.homeLabel ?? "TBD"} <span className="text-subtle">v</span> {m.awayTeam?.name ?? m.awayLabel ?? "TBD"}
                          {m.field ? <span className="text-subtle"> · {m.field}</span> : null}
                        </span>
                        <span className={cn("ml-auto shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold", m.refereeId ? "bg-surface-3 text-fg" : "bg-live/15 text-red-300")}>
                          {m.refereeId ? names.get(m.refereeId) : "No referee"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No upcoming games.</p>
        )}
      </Panel>
    </div>
  );
}
