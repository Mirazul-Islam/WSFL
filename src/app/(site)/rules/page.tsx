import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { HANDBOOK } from "@/lib/handbook";
import { LEAGUE } from "@/lib/league";

export const metadata: Metadata = { title: "Rules" };

export default function RulesPage() {
  return (
    <>
      <PageHeader eyebrow="Tournament handbook · Winter 2026" title="Rules">
        Everything teams and players need to know. By registering, every player agrees to these rules and signs the participant waiver.
      </PageHeader>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-10 sm:px-6 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <nav className="sticky top-24 grid gap-1 text-sm">
            {HANDBOOK.map((s, i) => (
              <a key={s.id} href={`#${s.id}`} className="rounded-lg px-3 py-2 text-muted hover:bg-surface-2 hover:text-fg">
                <span className="mr-2 font-display text-gold">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </a>
            ))}
          </nav>
        </aside>
        <div className="space-y-14">
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              ["8 v 8", "incl. goalkeeper"],
              ["2 × 25'", "5' half-time"],
              [`$${LEAGUE.fees.team}`, `first ${LEAGUE.fees.playersIncluded} players`],
              ["10–16", "players per roster"],
            ].map(([v, l]) => (
              <div key={v} className="card p-4">
                <p className="display text-3xl text-gold">{v}</p>
                <p className="text-xs uppercase tracking-wider text-muted">{l}</p>
              </div>
            ))}
          </div>
          {HANDBOOK.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="display mb-5 flex items-baseline gap-3 text-4xl">
                <span className="text-gold">{String(i + 1).padStart(2, "0")}</span> {s.title}
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {s.rules.map((r) => (
                  <div key={r.title} className="card p-5">
                    <h3 className="font-semibold text-gold-2">{r.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{r.text}</p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
