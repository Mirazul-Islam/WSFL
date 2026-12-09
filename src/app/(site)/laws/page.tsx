import type { Metadata } from "next";
import Link from "next/link";
import { FieldDiagram, LawsBook } from "@/components/laws-book";
import { DEFINITIONS, LAW_FACTS, LAWS_AUTHOR } from "@/lib/laws";

export const metadata: Metadata = {
  title: "Laws of the Game",
  description: "The 17 laws of 8-a-side football as played in Wise SFL: field, players, fouls and cards, free kicks, penalties and restarts.",
};

export default function LawsPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_120%,rgba(255,194,26,0.16),transparent_55%)]" />
        <div className="hex-bg absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_40%_40%,black,transparent_75%)]" />
        <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-10 pt-10 sm:px-6 md:pb-14 md:pt-16 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow">Wise SFL · 8-a-side</p>
            <h1 className="display mt-3 text-[clamp(3rem,12vw,6.5rem)] leading-[0.9]">
              Laws of
              <br />
              <span className="foil-text">the game</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
              The 17 laws our referees play by, from the size of the field to what earns a red card. Anything marked{" "}
              <span className="rounded-md bg-gold px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wider text-ink">Wise SFL rule</span>{" "}
              comes from our <Link href="/rules" className="text-gold underline-offset-2 hover:underline">tournament handbook</Link>, which applies where the two differ.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
              {LAW_FACTS.map((f) => (
                <div key={f.label} className="rounded-2xl border border-line bg-surface/80 p-3 sm:p-4">
                  <p className="display text-2xl text-gold sm:text-3xl">{f.big}</p>
                  <p className="mt-1 text-xs leading-snug text-muted">{f.label}</p>
                </div>
              ))}
            </div>
          </div>
          <FieldDiagram />
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 md:py-14">
        <dl className="mb-8 grid gap-3 sm:grid-cols-2">
          {DEFINITIONS.map((d) => (
            <div key={d.term} className="rounded-2xl border border-line bg-surface p-4">
              <dt className="eyebrow">{d.term}</dt>
              <dd className="mt-1 text-sm text-muted">{d.text}</dd>
            </div>
          ))}
        </dl>

        <LawsBook />

        <p className="mt-10 border-t border-line pt-6 text-sm text-subtle">
          Adapted for Wise SFL from the league's referee presentation by {LAWS_AUTHOR}. Anything not covered here follows the FIFA Laws of the Game.
          Questions about a call? <Link href="/contact" className="text-gold hover:underline">Ask the league</Link>.
        </p>
      </div>
    </>
  );
}
