import Link from "next/link";
import { FieldDiagram, LawsBook } from "@/components/laws-book";
import { AdminHeader } from "@/components/staff-shell";
import { LAWS, RESTARTS } from "@/lib/laws";

export const metadata = { title: "Laws of the Game" };

export default async function RefereeLawsPage({ searchParams }: { searchParams: Promise<{ match?: string }> }) {
  const match = Number((await searchParams).match) || null;
  const cards = LAWS.find((l) => l.n === 12)!.blocks.filter((b) => b.kind === "card");

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {match && (
        <Link href={`/referee/matches/${match}`} className="btn-gold btn-sm">
          ← Back to the match
        </Link>
      )}
      <AdminHeader title="Laws of the Game" sub="Your quick reference on the pitch. Search any word, or open a law for the full text." />

      <section>
        <h2 className="eyebrow mb-3">Restarts at a glance</h2>
        <div className="card divide-y divide-line overflow-hidden">
          {RESTARTS.map((r) => (
            <div key={r.what} className="grid gap-1 p-3.5 sm:grid-cols-[1fr_1.3fr_auto] sm:items-center sm:gap-4">
              <p className="text-sm text-muted">{r.what}</p>
              <p className="font-semibold">{r.restart}</p>
              {r.dist ? <span className="w-fit rounded-md bg-gold/15 px-2 py-0.5 text-xs font-semibold text-gold">{r.dist}</span> : <span />}
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-subtle">Every free kick is indirect. No offside. Keeper holding the ball over 6 seconds: yellow card. Any slide: foul (penalty inside the area).</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {cards.map((c) =>
          c.kind === "card" ? (
            <div key={c.tone} className={c.tone === "yellow" ? "rounded-2xl border border-amber-400/40 bg-amber-400/[.07] p-4" : "rounded-2xl border border-live/40 bg-live/[.07] p-4"}>
              <p className="mb-2 flex items-center gap-2 font-semibold">
                <span className={c.tone === "yellow" ? "inline-block h-5 w-3.5 rounded-[3px] bg-amber-300" : "inline-block h-5 w-3.5 rounded-[3px] bg-live"} aria-hidden />
                {c.tone === "yellow" ? "Yellow card" : "Red card"}
              </p>
              <ul className="space-y-1 text-sm leading-relaxed text-fg/90">
                {c.items.map((t) => (
                  <li key={t} className="relative pl-3.5 before:absolute before:left-0 before:top-[.65em] before:size-1 before:rounded-full before:bg-current">
                    {t.replace(/;$|, or$|; or$/, "")}
                  </li>
                ))}
              </ul>
            </div>
          ) : null,
        )}
      </section>

      <section>
        <h2 className="eyebrow mb-3">All 17 laws</h2>
        <LawsBook variant="referee" />
      </section>

      <FieldDiagram />
    </div>
  );
}
