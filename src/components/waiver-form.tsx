"use client";

import { useState } from "react";
import { signWaiver } from "@/app/waiver/actions";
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

export function WaiverForm({ token, defaults, preview = false }: { token: string; defaults: { name: string; dob: string; email: string; phone: string }; preview?: boolean }) {
  const [dob, setDob] = useState(defaults.dob);
  const minor = /^\d{4}-\d{2}-\d{2}$/.test(dob) && age(dob) < 19;

  return (
    <ActionForm action={signWaiver} className="space-y-8">
      <input type="hidden" name="token" value={token} />

      <section className="space-y-4">
        <h2 className="display text-2xl">1 · Your details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full legal name"><input className="input" name="fullName" defaultValue={defaults.name} required autoComplete="name" /></Field>
          <Field label="Date of birth"><input className="input" type="date" name="dateOfBirth" value={dob} onChange={(e) => setDob(e.target.value)} required /></Field>
          <Field label="Email"><input className="input" type="email" name="email" defaultValue={defaults.email} autoComplete="email" /></Field>
          <Field label="Phone"><input className="input" type="tel" name="phone" defaultValue={defaults.phone} autoComplete="tel" /></Field>
          <Field label="Emergency contact name"><input className="input" name="emergencyName" required /></Field>
          <Field label="Emergency contact phone"><input className="input" type="tel" name="emergencyPhone" required /></Field>
          <Field label="Medical conditions or allergies (optional)" className="sm:col-span-2" hint="Anything the organizers or first-aiders should know. Kept private.">
            <textarea className="input" name="medicalNotes" rows={2} />
          </Field>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="display text-2xl">2 · Read &amp; agree</h2>
        <div className="space-y-3">
          {WAIVER_SECTIONS.map((s) => (
            <div key={s.id} className="rounded-2xl border border-line bg-surface-2 p-5">
              <h3 className="font-semibold text-gold-2">{s.title}</h3>
              <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
                {s.body.map((b, i) => <p key={i}>{b}</p>)}
              </div>
              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-surface-3 px-4 py-3 text-sm font-medium">
                <input type="checkbox" name={`agree_${s.id}`} required className="mt-0.5 size-5 shrink-0 accent-[#FFC21A]" />
                I have read and agree to {s.title.replace(/^\d+\.\s*/, "").toLowerCase()}.
              </label>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="display text-2xl">3 · Sign</h2>
        <SignaturePad name="signature" label="Participant signature" />
        {minor && (
          <div className="space-y-4 rounded-2xl border border-gold/40 bg-gold/5 p-5">
            <p className="text-sm font-semibold text-gold">Participant is under 19 — a parent or legal guardian must also sign.</p>
            <p className="text-sm text-muted">{MINOR_CLAUSE}</p>
            <Field label="Parent / guardian full name"><input className="input" name="guardianName" required /></Field>
            <SignaturePad name="guardianSignature" label="Parent / guardian signature" />
            <label className="flex items-start gap-3 text-sm font-medium">
              <input type="checkbox" name="agree_guardian" required className="mt-0.5 size-5 accent-[#FFC21A]" /> I am the parent/legal guardian and I consent.
            </label>
          </div>
        )}
      </section>

      {preview ? (
        <p className="rounded-xl bg-surface-3 px-4 py-3 text-sm text-muted">Preview mode — players sign from their personal or team link.</p>
      ) : (
        <Submit className="w-full py-4 text-base" pendingText="Submitting…">Sign waiver</Submit>
      )}
    </ActionForm>
  );
}
