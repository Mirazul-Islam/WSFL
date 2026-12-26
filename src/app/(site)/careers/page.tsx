import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, Submit } from "@/components/forms";
import { PageHeader } from "@/components/page-header";
import { DAYS, EXPERIENCE, REFEREE_JOB } from "@/lib/careers";
import { LEAGUE } from "@/lib/league";
import { applyForReferee } from "./actions";

export const metadata: Metadata = {
  title: "Careers",
  description: `Referee with ${LEAGUE.name} in Halifax: ${REFEREE_JOB.pay} ${REFEREE_JOB.payUnit}, on call. Apply online.`,
};

export default function CareersPage() {
  return (
    <>
      <PageHeader eyebrow="Careers" title={<>Referee <span className="text-gold">with us</span></>}>
        <p className="max-w-2xl">We&apos;re hiring referees for matches at the {LEAGUE.venue} in {LEAGUE.city}. Apply below; it takes about two minutes.</p>
      </PageHeader>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.3fr] lg:items-start">
        <section className="card-back rounded-3xl border border-gold/30 p-6 sm:p-8">
          <span className="pill bg-win/15 text-green-300">Hiring now</span>
          <h2 className="display mt-4 text-5xl">{REFEREE_JOB.title}</h2>
          <dl className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-ink/40 p-4">
              <dt className="text-xs text-muted">Pay</dt>
              <dd className="mt-1"><span className="display text-4xl text-gold">{REFEREE_JOB.pay}</span> <span className="text-sm text-muted">{REFEREE_JOB.payUnit}</span></dd>
            </div>
            <div className="rounded-2xl border border-line bg-ink/40 p-4">
              <dt className="text-xs text-muted">Type</dt>
              <dd className="display mt-1 text-4xl">{REFEREE_JOB.type}</dd>
            </div>
          </dl>

          <h3 className="mt-7 font-semibold">What on call means</h3>
          <p className="mt-1.5 text-sm text-muted">There are no fixed weekly hours. When a match needs a referee, we contact you, and you&apos;re paid for the hours you work.</p>

          <h3 className="mt-5 font-semibold">What you&apos;ll do</h3>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted marker:text-gold">
            <li>Run the match and keep it safe and fair</li>
            <li>Record goals and cards on your phone in our referee console</li>
            <li>Send a short report if something happens</li>
          </ul>
          <p className="mt-5 text-sm text-muted">
            Want to see how we play first? Read the <Link href="/laws" className="font-semibold text-gold hover:text-gold-2">Laws of the Game</Link> and the{" "}
            <Link href="/rules" className="font-semibold text-gold hover:text-gold-2">tournament rules</Link>.
          </p>
        </section>

        <section className="card p-6 sm:p-8">
          <h2 className="display text-3xl">Apply to referee</h2>
          <ActionForm action={applyForReferee} className="mt-5 space-y-5">
            <input type="hidden" name="t" value={Date.now()} />
            {/* Honeypot: hidden from people, filled in by bots. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
              <label>
                Website <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <Field label="Full name">
              <input name="name" className="input" required minLength={2} maxLength={120} autoComplete="name" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email">
                <input name="email" type="email" className="input" required autoComplete="email" />
              </Field>
              <Field label="Phone">
                <input name="phone" type="tel" className="input" required autoComplete="tel" />
              </Field>
            </div>
            <fieldset>
              <legend className="label">Which days can you usually work?</legend>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {DAYS.map((d) => (
                  <label key={d} className="cursor-pointer rounded-xl border border-line-2 bg-surface-2 py-2.5 text-center text-sm font-semibold text-muted transition has-[:checked]:border-gold has-[:checked]:bg-gold has-[:checked]:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold">
                    <input type="checkbox" name="days" value={d} className="sr-only" />
                    {d}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Refereeing experience">
              <select name="experience" className="input" required defaultValue="">
                <option value="" disabled>Choose…</option>
                {EXPERIENCE.map((e) => <option key={e}>{e}</option>)}
              </select>
            </Field>
            <Field label="Anything else we should know? (optional)">
              <textarea name="message" className="input" rows={4} maxLength={3000} placeholder="Where you've refereed or played, times that don't work…" />
            </Field>
            <Submit className="w-full py-3.5" pendingText="Sending…">
              Send application
            </Submit>
            <p className="text-xs text-subtle">
              Only the league organizers see your application. See our <Link href="/privacy" className="underline hover:text-fg">privacy policy</Link>.
            </p>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
