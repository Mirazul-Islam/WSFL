import Link from "next/link";
import type { Metadata } from "next";
import { Handbook, RulesDeck, type DeckCard } from "@/components/rules-deck";
import { HANDBOOK } from "@/lib/handbook";
import { LEAGUE } from "@/lib/league";
import { getActiveSeason } from "@/lib/queries";

export const metadata: Metadata = { title: "Rules", description: "How Wise SFL works: the game in 60 seconds, and the full tournament handbook." };

export default async function RulesPage() {
  const season = await getActiveSeason();
  const xWin = season?.crossoverWinPoints ?? 1;
  const xDraw = season?.crossoverDrawPoints ?? 1;
  const q = season?.qualifiersPerGroup ?? 2;
  const r = LEAGUE.roster;

  const cards: DeckCard[] = [
    { big: `${r.onField} v ${r.onField}`, title: "Eight a side", text: `Seven outfield players and a keeper. You need at least ${r.minToStart} to start, and nine on the field costs three points.` },
    { big: "2×25'", title: "Two halves", text: "Two 25-minute halves with a five-minute break. The final runs a full hour. Unlimited substitutions.", tone: "blue" },
    { big: "2 × 5", title: "The format", text: "Two groups of five teams. Every team plays five games: four in its own group, plus one crossover game against a team from the opposite group.", tone: "gold" },
    { big: "3 · " + xWin, title: "Points", text: `Regular (group) wins are worth 3 points, and a draw is 1. A crossover win is worth ${xWin} point${xWin === 1 ? "" : "s"}${xDraw ? `, a crossover draw ${xDraw}` : ""}, and it counts in your own group's table.`, tone: "green" },
    { big: `Top ${q}`, title: "To the semis", text: `The top ${q} in each group go through: A1 v B2 and A2 v B1, then the final for the trophy and $1,000.` },
    { big: "No slide", title: "Stay on your feet", text: "Any slide is a foul, and a penalty if it happens inside the box.", tone: "red" },
    { big: "Indirect", title: "Free kicks", text: "Every free kick is indirect. Throw-ins are taken by hand, never by foot. A corner can go straight in.", tone: "blue" },
    { big: "6 sec", title: "Keepers, let go", text: "A goalkeeper holding the ball for more than six seconds gets a yellow card. Back-pass handled = free kick outside the box." },
    { big: "Red", title: "Cards", text: "A straight red or two yellows in one match: off the pitch, off the bench, and suspended. The referee decides how long.", tone: "red" },
    { big: "(C)", title: "Captains talk", text: "Only the captain speaks to the referee, calmly. Referee decisions are final, and video won't change a score.", tone: "green" },
    { big: "10′ late", title: "Be on time", text: "Ten minutes late costs three points. A no-show is a 3–0 loss and a three-point deduction. Give 24 hours' notice.", tone: "red" },
    { big: "Zero", title: "Tolerance", text: "Fighting, hate, racism or swearing at people means dismissal, with no appeals. Teams answer for their players.", tone: "red" },
    { big: "Sign", title: "The waiver", text: "Every player signs the waiver before they play, and that's what prints their sticker in the album.", tone: "gold" },
  ];

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_120%,rgba(255,194,26,0.18),transparent_55%)]" />
        <div className="hex-bg absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_40%_40%,black,transparent_75%)]" />
        <div className="beam left-[80%] -z-10" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 md:pb-14 md:pt-16">
          <p className="eyebrow">Tournament handbook · {season?.label ?? "Winter 2026"}</p>
          <h1 className="display mt-3 text-[clamp(3rem,12vw,6.5rem)] leading-[0.9]">
            How it <span className="foil-text">works</span>
          </h1>
          <p className="mt-4 max-w-xl text-muted">
            The game in 60 seconds, then every rule in full. By registering, every player agrees to these rules and signs the participant waiver.
          </p>
          <dl className="mt-7 grid max-w-2xl grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface/70 backdrop-blur sm:grid-cols-4">
            {[
              [`$${LEAGUE.fees.team}`, `first ${LEAGUE.fees.playersIncluded} players`],
              [`$${LEAGUE.fees.extraPlayer}`, "each extra player"],
              [`${r.min}–${r.max}`, "players per roster"],
              ["$1,000", "and the trophy"],
            ].map(([v, l]) => (
              <div key={l} className="flex flex-col-reverse border-b border-r border-line p-4 sm:border-b-0 [&:nth-child(2n)]:border-r-0 sm:[&:nth-child(2n)]:border-r sm:last:border-r-0">
                <dt className="text-[10px] uppercase tracking-widest text-subtle">{l}</dt>
                <dd className="display text-3xl text-gold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-10 sm:px-6">
        <section>
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Swipe through</p>
              <h2 className="display mt-1 text-4xl">The game in 60 seconds</h2>
            </div>
          </div>
          <RulesDeck cards={cards} />
        </section>

        <Link href="/laws" className="group flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-gold/30 bg-gradient-to-r from-gold/15 to-transparent p-5 transition hover:border-gold/60 sm:p-6">
          <div>
            <p className="eyebrow">On the pitch</p>
            <p className="display mt-1 text-3xl">Laws of the game</p>
            <p className="mt-1 text-sm text-muted">All 17 laws our referees use: fouls and cards, free kicks, penalties, corners and restarts.</p>
          </div>
          <span className="btn-gold">Read the laws →</span>
        </Link>

        <section>
          <div className="mb-2">
            <p className="eyebrow">The fine print</p>
            <h2 className="display mt-1 text-4xl">Full handbook</h2>
          </div>
          <Handbook sections={HANDBOOK} />
        </section>
      </div>
    </>
  );
}
