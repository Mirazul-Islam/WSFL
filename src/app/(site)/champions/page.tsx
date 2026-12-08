import type { Metadata } from "next";
import { ChampionsGallery, type EditionCard, type GalleryItem } from "@/components/gallery-grid";
import { PageHeader } from "@/components/page-header";
import { GALLERY } from "@/lib/gallery";
import { CHAMPIONS, CURRENT_EDITION, LEAGUE } from "@/lib/league";

export const metadata: Metadata = { title: "Past champions", description: "Every Wise SFL champion, edition by edition." };

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

export default function GalleryPage() {
  // Photos with an edition come first (in edition order) so the viewer steps through history in order.
  const sorted = [...GALLERY].sort((a, b) => (a.edition ?? 99) - (b.edition ?? 99));
  const items: GalleryItem[] = sorted.map((g) => {
    const champ = g.edition ? CHAMPIONS.find((c) => c.edition === g.edition) : undefined;
    return {
      src: g.src,
      width: g.width,
      height: g.height,
      label: champ ? `${ordinal(champ.edition)} SFL champions · ${champ.team}` : "Wise SFL trophy night",
    };
  });

  const titles: Record<string, number> = {};
  const editions: EditionCard[] = CHAMPIONS.map((c) => {
    titles[c.team] = (titles[c.team] ?? 0) + 1;
    return {
      edition: c.edition,
      ordinal: ordinal(c.edition),
      team: c.team,
      stars: titles[c.team],
      photos: sorted.flatMap((g, i) => (g.edition === c.edition ? [i] : [])),
    };
  });
  const honours = Object.entries(titles)
    .map(([team, n]) => ({ team, n, years: CHAMPIONS.filter((c) => c.team === team).map((c) => ordinal(c.edition)) }))
    .sort((a, b) => b.n - a.n || a.team.localeCompare(b.team));
  const extras = sorted.flatMap((g, i) => (g.edition ? [] : [i]));

  return (
    <>
      <PageHeader eyebrow="Champions history" title={<>Hall of <span className="text-gold">champions</span></>}>
        {CHAMPIONS.length} editions of trophies, medals and celebrations at the {LEAGUE.venue}. Stars show each club&rsquo;s title count.
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <section className="mb-14">
          <h2 className="display text-3xl">Roll of honour</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {honours.map((h, i) => (
              <div key={h.team} className={`card flex items-center gap-4 p-4 ${i === 0 ? "border-gold/50 bg-gold/5" : ""}`}>
                <span className="display w-10 shrink-0 text-center text-4xl text-gold">{h.n}</span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{h.team}</p>
                  <p className="text-xs text-muted">
                    {h.n === 1 ? "Title" : "Titles"}: {h.years.join(", ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <h2 className="display mb-5 text-3xl">Every final</h2>
        <ChampionsGallery items={items} editions={editions} extras={extras} next={{ ordinal: ordinal(CURRENT_EDITION) }} />
      </div>
    </>
  );
}
