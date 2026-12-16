"use client";

import { useState } from "react";
import { signWaiver } from "@/app/waiver/actions";
import { cn } from "@/lib/utils";
import { MINOR_CLAUSE, WAIVER_SECTIONS } from "@/lib/waiver";
import { ActionForm, Field, Submit } from "./forms";
import { SignaturePad } from "./signature-pad";

function age(dob: string) {
  const [y, m, d] = dob.split("-").map(Number);
  const n = new Date();
  let a = n.getFullYear() - y;
  if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) a--;
  return a;
}

const RELATIONS = ["Parent", "Partner / spouse", "Brother / sister", "Relative", "Friend", "Roommate"];

export function WaiverForm({ token, defaults, preview = false }: { token: string; defaults: { name: string; dob: string; email: string; phone: string }; preview?: boolean }) {
  const [dob, setDob] = useState(defaults.dob);
  const [agreed, setAgreed] = useState<Record<string, boolean>>({});
  const minor = /^\d{4}-\d{2}-\d{2}$/.test(dob) && age(dob) < 19;
  const done = WAIVER_SECTIONS.filter((s) => agreed[s.id]).length;
  const [reread, setReread] = useState<Record<string, boolean>>({});
  const today = new Date().toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "America/Halifax" });

  return (
    <ActionForm action={signWaiver} className="space-y-6">
      <input type="hidden" name="token" value={token} />

      <Step n={1} title="About you" sub="As it appears on your ID.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full legal name" className="sm:col-span-2">
            <input className="input" name="fullName" defaultValue={defaults.name} required autoComplete="name" />
          </Field>
          <Field label="Date of birth" hint={minor ? "Under 19: a parent or guardian signs too (step 4)." : undefined}>
            <input className="input" type="date" name="dateOfBirth" value={dob} onChange={(e) => setDob(e.target.value)} required max={new Date().toISOString().slice(0, 10)} />
          </Field>
          <Field label="Mobile number">
            <input className="input" type="tel" name="phone" defaultValue={defaults.phone} autoComplete="tel" placeholder="902-555-0123" />
          </Field>
          <Field label="Email" className="sm:col-span-2" hint="We only use it for league updates and a copy of this waiver.">
            <input className="input" type="email" name="email" defaultValue={defaults.email} autoComplete="email" />
          </Field>
        </div>
      </Step>

      <Step n={2} title="Emergency contact & health" sub="Someone we can call if you get hurt. Not a teammate on the pitch with you.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Their name">
            <input className="input" name="emergencyName" required />
          </Field>
          <Field label="Relationship">
            <input className="input" name="emergencyRelation" list="relations" placeholder="Parent, partner…" required />
            <datalist id="relations">{RELATIONS.map((r) => <option key={r} value={r} />)}</datalist>
          </Field>
          <Field label="Their phone">
            <input className="input" type="tel" name="emergencyPhone" required placeholder="902-555-0123" />
          </Field>
        </div>
        <div className="mt-5 rounded-2xl border border-line bg-surface-2 p-4">
          <p className="text-sm font-semibold">Health information</p>
          <p className="mt-0.5 text-xs text-muted">Leave blank if none. Only organizers, first-aiders and paramedics see this.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <Field label="Medical conditions or injuries" hint="Asthma, diabetes, heart, epilepsy, recent injuries…">
              <textarea className="input" name="medicalNotes" rows={2} />
            </Field>
            <Field label="Allergies" hint="Medicines, food, bee stings…">
              <textarea className="input" name="allergies" rows={2} />
            </Field>
            <Field label="Medications" hint="Anything you take regularly, or carry (inhaler, EpiPen).">
              <textarea className="input" name="medications" rows={2} />
            </Field>
          </div>
        </div>
      </Step>

      <Step
        n={3}
        title="Read & agree"
        sub="Tick each part once you've read it."
        aside={
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold tabular-nums", done === WAIVER_SECTIONS.length ? "bg-win/15 text-green-400" : "bg-surface-3 text-muted")}>
            {done}/{WAIVER_SECTIONS.length}
          </span>
        }
      >
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${(done / WAIVER_SECTIONS.length) * 100}%` }} />
        </div>
        <div className="space-y-3">
          {WAIVER_SECTIONS.map((s) => (
            <div key={s.id} className={cn("rounded-2xl border p-5 transition", agreed[s.id] ? "border-win/30 bg-win/[.04]" : "border-line bg-surface-2")}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-gold-2">{s.title}</h3>
                {agreed[s.id] && (
                  <button
                    type="button"
                    onClick={() => setReread((r) => ({ ...r, [s.id]: !r[s.id] }))}
                    className="shrink-0 text-xs font-semibold text-muted underline-offset-2 hover:text-fg hover:underline"
                  >
                    {reread[s.id] ? "Hide text" : "Read again"}
                  </button>
                )}
              </div>
              {/* The text scrolls inside its own box so the page stays short; it folds away once agreed. */}
              {(!agreed[s.id] || reread[s.id]) && (
                <div className="relative mt-2">
                  <div className="max-h-64 space-y-2 overflow-y-auto overscroll-contain pr-2 text-sm leading-relaxed text-muted">
                    {s.body.map((b, i) => (
                      <p key={i}>{b}</p>
                    ))}
                    <div className="h-4" />
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-surface-2 to-transparent" />
                </div>
              )}
              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-surface-3 px-4 py-3 text-sm font-medium">
                <input
                  type="checkbox"
                  name={`agree_${s.id}`}
                  required
                  checked={!!agreed[s.id]}
                  onChange={(e) => setAgreed((a) => ({ ...a, [s.id]: e.target.checked }))}
                  className="mt-0.5 size-5 shrink-0 accent-[#FFC21A]"
                />
                <span>
                  I have read and agree to <span className="text-fg">{s.title.replace(/^\d+\.\s*/, "")}</span>
                  {agreed[s.id] && <span className="ml-1.5 text-green-400">✓</span>}
                </span>
              </label>
            </div>
          ))}
        </div>
      </Step>

      <Step n={4} title="Sign" sub={`Signed electronically on ${today}.`}>
        <SignaturePad name="signature" label="Your signature (draw with your finger)" />
        {minor && (
          <div className="mt-5 space-y-4 rounded-2xl border border-gold/40 bg-gold/5 p-5">
            <p className="text-sm font-semibold text-gold">Under 19: a parent or legal guardian must also sign.</p>
            <p className="text-sm text-muted">{MINOR_CLAUSE}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Parent / guardian full legal name">
                <input className="input" name="guardianName" required />
              </Field>
              <Field label="Relationship to the player">
                <input className="input" name="guardianRelation" list="guardian-relations" required placeholder="Mother, father, legal guardian…" />
                <datalist id="guardian-relations">{["Mother", "Father", "Legal guardian", "Grandparent"].map((r) => <option key={r} value={r} />)}</datalist>
              </Field>
              <Field label="Parent / guardian phone">
                <input className="input" type="tel" name="guardianPhone" required placeholder="902-555-0123" />
              </Field>
              <Field label="Parent / guardian email" hint="We send them a copy of this waiver.">
                <input className="input" type="email" name="guardianEmail" required />
              </Field>
            </div>
            <SignaturePad name="guardianSignature" label="Parent / guardian signature" />
            <label className="flex items-start gap-3 text-sm font-medium">
              <input type="checkbox" name="agree_guardian" required className="mt-0.5 size-5 accent-[#FFC21A]" /> I am the parent or legal guardian (or have legal authority to sign for them) and I consent, including to emergency treatment.
            </label>
          </div>
        )}
      </Step>

      {preview ? (
        <p className="rounded-xl bg-surface-3 px-4 py-3 text-sm text-muted">Preview only. Players sign from the personal link their captain sends them.</p>
      ) : (
        <Submit className="w-full py-4 text-base" pendingText="Submitting…">
          Sign waiver
        </Submit>
      )}
    </ActionForm>
  );
}

function Step({ n, title, sub, aside, children }: { n: number; title: string; sub?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gold font-display text-lg text-ink">{n}</span>
        <div className="min-w-0 flex-1">
          <h2 className="display text-2xl leading-none">{title}</h2>
          {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}
