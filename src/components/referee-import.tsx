"use client";

import { useActionState, useState } from "react";
import { importReferees, type RefImportState, type RefRow } from "@/app/admin/referees/actions";
import { CopyButton } from "@/components/copy-button";
import { safely } from "@/lib/net";
import { cn } from "@/lib/utils";

const ACCOUNT: Record<RefRow["account"], { label: string; cls: string }> = {
  new: { label: "New login", cls: "bg-gold/15 text-gold" },
  referee: { label: "Existing referee", cls: "bg-surface-3 text-muted" },
  admin: { label: "Admin", cls: "bg-surface-3 text-muted" },
  captain: { label: "Captain + referee", cls: "bg-sky-400/15 text-sky-300" },
  missing: { label: "Needs an email", cls: "bg-live/15 text-red-300" },
};

export function RefereeImport({ mailOn }: { mailOn: boolean }) {
  const [state, action, pending] = useActionState(
    async (prev: RefImportState, fd: FormData) => (await safely(() => importReferees(prev, fd))) as RefImportState,
    null,
  );
  // Controlled, so the form keeps what was typed after "Preview" (React resets uncontrolled forms after an action).
  const [lines, setLines] = useState("");
  const [replace, setReplace] = useState(false);
  const [send, setSend] = useState(mailOn);
  const logins = state?.saved ? (state.rows ?? []).filter((r) => r.password) : [];
  const loginText = logins.map((r) => `${r.name}: ${r.email} / ${r.password}`).join("\n");

  return (
    <div className="space-y-5">
      <form action={action} className="space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">One referee per line</span>
          <textarea
            name="lines"
            value={lines}
            onChange={(e) => setLines(e.target.value)}
            rows={8}
            required
            className="input font-mono text-[13px] leading-relaxed"
            placeholder={"Ashok | ashok@example.com | Dec 14; Dec 29; Jan 9\nIslombik | islom@example.com | Dec 22 9pm; Dec 22 10pm; Dec 23 10pm"}
          />
        </label>
        <p className="text-xs leading-relaxed text-muted">
          <b className="text-fg">Name | email | dates</b>, dates separated by “;”. Add a time (<code>9pm</code>) for one game in that hour, or just the date for any game
          that day: those are shared out between everyone free that day. Nobody gets their own team's game or two games at once. Someone without an email is
          skipped until you add it.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="replace" className="accent-gold" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Replace referees already on these games
          </label>
          <label className={cn("flex items-center gap-2", !mailOn && "opacity-50")}>
            <input type="checkbox" name="send" className="accent-gold" disabled={!mailOn} checked={send} onChange={(e) => setSend(e.target.checked)} /> Email each referee their login and games
            {!mailOn && <span className="text-xs text-subtle">(set up Gmail first)</span>}
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button name="intent" value="preview" className="btn-ghost" disabled={pending}>
            {pending ? "Working…" : "1. Preview"}
          </button>
          <button name="intent" value="save" className="btn-gold" disabled={pending}>
            2. Create logins &amp; assign games
          </button>
        </div>
      </form>

      {state?.error && <p className="rounded-xl border border-live/40 bg-live/10 px-4 py-3 text-sm text-red-300">{state.error}</p>}

      {state?.rows && (
        <div className="space-y-4">
          <div className={cn("rounded-xl border px-4 py-3 text-sm", state.saved ? "border-win/40 bg-win/10 text-green-300" : "border-line-2 bg-surface-2 text-muted")}>
            {state.saved ? (
              <>
                <b>Saved.</b> {state.rows.reduce((n, r) => n + r.games.length, 0)} games assigned.{state.replaced ? ` ${state.replaced} replaced an earlier referee.` : ""} {state.mailed}
              </>
            ) : (
              <>
                <b className="text-fg">Preview: nothing is saved yet.</b> Check it, then press “Create logins &amp; assign games”.
              </>
            )}
          </div>

          {logins.length > 0 && (
            <div className="rounded-2xl border border-gold/40 bg-gold/10 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-gold">New logins: copy these now, the passwords won't be shown again</p>
                <CopyButton text={`Wise SFL referee logins (log in at the site's /login page)\n${loginText}`} label="Copy all" className="btn-gold btn-sm" />
              </div>
              <ul className="space-y-1.5 font-mono text-sm">
                {logins.map((r) => (
                  <li key={r.email} className="flex flex-wrap gap-x-3">
                    <span className="font-sans font-semibold">{r.name}</span>
                    <span className="text-muted">{r.email}</span>
                    <span className="text-gold-2">{r.password}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {state.rows.map((r, i) => (
              <div key={i} className="card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{r.name}</p>
                  <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-semibold", ACCOUNT[r.account].cls)}>
                    {ACCOUNT[r.account].label}
                    {r.team ? ` · ${r.team}` : ""}
                  </span>
                </div>
                {r.email && <p className="text-xs text-subtle">{r.email}</p>}
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[.18em] text-subtle">{r.games.length} game{r.games.length === 1 ? "" : "s"}</p>
                <ul className="mt-1 space-y-1 text-sm">
                  {r.games.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
                {r.notes.length > 0 && (
                  <ul className="mt-3 space-y-0.5 text-xs text-amber-300/90">
                    {r.notes.map((n) => (
                      <li key={n}>• {n}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          {state.open && state.open.length > 0 && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm">
              <p className="font-semibold text-amber-200">Still no referee on these dates ({state.open.length})</p>
              <ul className="mt-1.5 space-y-0.5 text-amber-100/80">
                {state.open.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
