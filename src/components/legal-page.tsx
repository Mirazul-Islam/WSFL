import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { LEAGUE } from "@/lib/league";

export type LegalSection = { title: string; body: React.ReactNode[] };

/** Shared layout for the Privacy and Terms pages: plain-language sections with a table of contents. */
export function LegalPage({ eyebrow, title, intro, updated, sections }: { eyebrow: string; title: string; intro: React.ReactNode; updated: string; sections: LegalSection[] }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title}>
        {intro}
        <p className="mt-2 text-xs text-subtle">Last updated {updated}</p>
      </PageHeader>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[240px_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ol className="sticky top-24 space-y-2 text-sm text-muted">
            {sections.map((s, i) => (
              <li key={s.title}>
                <a href={`#s${i + 1}`} className="hover:text-fg">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-3xl space-y-10">
          {sections.map((s, i) => (
            <section key={s.title} id={`s${i + 1}`} className="scroll-mt-24">
              <h2 className="display text-3xl">
                <span className="text-gold">{i + 1}.</span> {s.title}
              </h2>
              <div className="mt-3 space-y-3 leading-relaxed text-muted [&_a]:text-gold [&_a:hover]:text-gold-2 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-fg">
                {s.body.map((b, j) => (
                  <div key={j}>{b}</div>
                ))}
              </div>
            </section>
          ))}
          <p className="border-t border-line pt-6 text-sm text-subtle">
            {LEAGUE.legal.name}, {LEAGUE.legal.form}. Registry ID {LEAGUE.legal.registryId}. Questions:{" "}
            <a className="text-gold" href={`mailto:${LEAGUE.email}`}>{LEAGUE.email}</a> or the <Link className="text-gold" href="/contact">contact form</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
