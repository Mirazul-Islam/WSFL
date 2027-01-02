import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChampionsCollection, type EditionCard, type GalleryItem, type NextEdition } from "@/components/champions-collection";
import { TrophyIcon } from "@/components/icons";
import { GALLERY } from "@/lib/gallery";
import { CHAMPIONS, CURRENT_EDITION, LEAGUE } from "@/lib/league";
import { getActiveSeason, getMatches } from "@/lib/public-data";
import { formatDay } from "@/lib/time";

export const metadata: Metadata = { title: "Past champions", description: "Every Wise SFL champion, edition by edition: the roll of honour, the dynasties and the photos." };

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

/** Deterministic "random" so the gold dust renders the same on server and client. */
const DUST = Array.from({ length: 34 }, (_, i) => {
  const r = (k: number) => ((Math.sin(i * 97.13 + k * 13.7) + 1) / 2) % 1;
  return {
    left: `${(r(1) * 100).toFixed(2)}%`,
    size: 2 + Math.round(r(2) * 4),
    duration: `${(9 + r(3) * 10).toFixed(1)}s`,
    delay: `-${(r(4) * 18).toFixed(1)}s`,
    drift: `${Math.round((r(5) - 0.5) * 120)}px`,
  };
});

async function nextFinal(): Promise<Pick<NextEdition, "finalLabel" | "finalAt">> {
  try {
    const season = await getActiveSeason();
    if (!season) return {};
    const final = (await getMatches(season.id)).find((m) => m.stage === "final");
    if (!final?.kickoffAt || final.kickoffAt.getTime() < Date.now()) return {};
    return { finalLabel: formatDay(final.kickoffAt), finalAt: final.timeTbc ? undefined : final.kickoffAt.toISOString() };
  } catch {
    return {}; // the page still renders without a database
  }
}

export default async function ChampionsPage() {
  // Photos with an edition come first, in edition order, so the viewer walks through history.
  const sorted = [...GALLERY].sort((a, b) => (a.edition ?? 99) - (b.edition ?? 99));
  const items: GalleryItem[] = sorted.map((g) => {
    const champ = g.edition ? CHAMPIONS.find((c) => c.edition === g.edition) : undefined;
    return {
      src: g.src,
      width: g.width,
      height: g.height,
      edition: champ?.edition,
      team: champ?.team,
      label: champ ? `${ordinal(champ.edition)} SFL champions · ${champ.team}` : "Wise SFL trophy night",
    };
  });

  const titles: Record<string, number> = {};
  const editions: EditionCard[] = CHAMPIONS.map((c) => {
    titles[c.team] = (titles[c.team] ?? 0) + 1;
    return { edition: c.edition, ordinal: ordinal(c.edition), team: c.team, stars: titles[c.team], photos: sorted.flatMap((g, i) => (g.edition === c.edition ? [i] : [])) };
  });
  const dynasties = Object.entries(titles)
    .map(([team, n]) => ({ team, n, editions: CHAMPIONS.filter((c) => c.team === team).map((c) => c.edition) }))
    .sort((a, b) => b.n - a.n || Math.min(...a.editions) - Math.min(...b.editions));
  const maxTitles = dynasties[0]?.n ?? 1;
  const reigning = editions[editions.length - 1];
  const reigningPhoto = reigning?.photos[0] !== undefined ? items[reigning.photos[0]] : null;
  const next: NextEdition = { edition: CURRENT_EDITION, ordinal: ordinal(CURRENT_EDITION), ...(await nextFinal()) };

  const stats = [
    { value: CHAMPIONS.length, label: "Finals played" },
    { value: dynasties.length, label: "Champion clubs" },
    { value: maxTitles, label: "Most titles by one club" },
    { value: "$1K", label: "To the winners" },
  ];

  return (
    <div className="overflow-x-clip">
      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative isolate flex min-h-[86vh] items-center overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_115%,rgba(255,194,26,0.22),transparent_55%),radial-gradient(ellipse_at_50%_-10%,rgba(255,255,255,0.07),transparent_50%)]" />
        <div className="hex-bg absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="beam left-[18%] -z-10" aria-hidden />
        <div className="beam beam-r left-[82%] -z-10" aria-hidden />
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          {DUST.map((d, i) => (
            <span
              key={i}
              className="dust"
              style={{ left: d.left, width: d.size, height: d.size, animationDuration: d.duration, animationDelay: d.delay, ["--drift" as string]: d.drift }}
            />
          ))}
        </div>
        <Image
          src="/brand/wise-sfl-crest-mono.svg"
          alt=""
          width={720}
          height={720}
          priority
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[min(90vw,720px)] -translate-x-1/2 -translate-y-1/2 opacity-[0.035]"
        />

        <div className="mx-auto w-full max-w-7xl px-4 py-20 text-center sm:px-6">
          <p className="eyebrow">Wise Street Football League · {LEAGUE.city}</p>
          <h1 className="display mt-5 text-[clamp(3.6rem,13vw,11rem)] leading-[0.86]">
            Hall of
            <br />
            <span className="foil-text">Champions</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base text-muted sm:text-lg">
            {CHAMPIONS.length} finals. {dynasties.length} clubs who lifted the trophy at the {LEAGUE.venue}. One question left: who writes chapter {CURRENT_EDITION}?
          </p>
          <dl className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse bg-ink/80 px-4 py-5 backdrop-blur">
                <dt className="mt-1 text-[11px] uppercase tracking-[0.16em] text-subtle">{s.label}</dt>
                <dd className="display foil-text text-5xl">{s.value}</dd>
              </div>
            ))}
          </dl>
          <a href="#collection" className="mt-12 inline-flex flex-col items-center gap-2 text-xs uppercase tracking-[0.2em] text-subtle hover:text-gold">
            The collection
            <span className="block h-10 w-px bg-gradient-to-b from-gold to-transparent" />
          </a>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-28 px-4 pt-24 sm:px-6">
        {/* ── Reigning champions ─────────────────────────────── */}
        {reigning && (
          <section className="reveal grid items-center gap-10 lg:grid-cols-[1.35fr_1fr]">
            <div className="gold-frame rounded-[28px] p-[2px] shadow-[0_40px_120px_-40px_rgba(255,194,26,0.45)]">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[26px] bg-surface-2">
                {reigningPhoto && (
                  <Image src={reigningPhoto.src} alt={reigningPhoto.label} fill sizes="(min-width: 1024px) 58vw, 100vw" className="ken-burns object-cover" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <span className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">
                  <TrophyIcon size={14} /> Reigning champions
                </span>
              </div>
            </div>
            <div>
              <p className="eyebrow">{reigning.ordinal} edition · The current holders</p>
              <h2 className="display mt-4 text-[clamp(3.5rem,9vw,7.5rem)] leading-[0.88]">
                <span className="foil-text">{reigning.team}</span>
              </h2>
              <p className="mt-6 max-w-md text-muted">
                They lifted the {ordinal(reigning.edition)} trophy and the $1,000 prize. Now every team in the {ordinal(CURRENT_EDITION)} edition is
                coming for the crown.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/matches" className="btn-gold">
                  {ordinal(CURRENT_EDITION)} edition fixtures
                </Link>
                <Link href="/standings" className="btn-ghost">
                  Live table
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ── Dynasties ──────────────────────────────────────── */}
        <section className="reveal">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Roll of honour</p>
              <h2 className="display mt-3 text-5xl sm:text-6xl">The dynasties</h2>
            </div>
            <p className="max-w-sm text-sm text-muted">Every club that has won the Wise SFL, ranked by titles. Ties go to whoever won first.</p>
          </div>
          <ol className="mt-10 space-y-3">
            {dynasties.map((d, i) => (
              <li
                key={d.team}
                className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 ${i === 0 ? "border-gold/60 bg-gradient-to-r from-gold/15 via-gold/5 to-transparent" : "border-line bg-surface"}`}
              >
                <div
                  className="absolute inset-y-0 left-0 -z-0 bg-gradient-to-r from-gold/10 to-transparent"
                  style={{ width: `${(d.n / maxTitles) * 100}%` }}
                  aria-hidden
                />
                <div className="relative flex flex-wrap items-center gap-x-5 gap-y-3">
                  <span className={`display w-10 text-center text-4xl ${i === 0 ? "foil-text" : "text-subtle"}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="display truncate text-2xl sm:text-3xl">
                      {d.team}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {i === 0 && <span className="rounded-md bg-gold px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">Most decorated</span>}
                      {d.editions.map((e) => (
                        <span key={e} className="rounded-md border border-line-2 bg-ink/60 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                          {ordinal(e)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5" aria-label={`${d.n} title${d.n > 1 ? "s" : ""}`}>
                    {Array.from({ length: d.n }, (_, k) => (
                      <span key={k} className="grid size-10 place-items-center rounded-xl bg-gold/10 text-gold shadow-[0_0_20px_-6px_rgba(255,194,26,0.7)]">
                        <TrophyIcon size={20} />
                      </span>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Collection ─────────────────────────────────────── */}
        <section id="collection" className="scroll-mt-24">
          <div className="reveal flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">The collection</p>
              <h2 className="display mt-3 text-5xl sm:text-6xl">Every final, every winner</h2>
            </div>
            <p className="max-w-sm text-sm text-muted">One card for every champion. Hover to catch the foil, and click a photo to see it full-screen.</p>
          </div>
          <div className="mt-10">
            <ChampionsCollection items={items} editions={editions} next={next} />
          </div>
        </section>
      </div>
    </div>
  );
}
