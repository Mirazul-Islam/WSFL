"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export type GalleryItem = { src: string; width: number; height: number; label: string };
export type EditionCard = { edition: number; ordinal: string; team: string; stars: number; photos: number[] };

/** Champions history: one card per edition (photos index into `items`), then any unmatched photos, with a shared full-screen viewer. */
export function ChampionsGallery({
  items,
  editions,
  extras,
  next,
}: {
  items: GalleryItem[];
  editions: EditionCard[];
  extras: number[];
  next: { ordinal: string };
}) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close, step]);

  const cur = open === null ? null : items[open];

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {editions.map((e) => {
          const first = e.photos[0];
          const photo = first === undefined ? null : items[first];
          return (
            <article key={e.edition} className="card group overflow-hidden p-0">
              <header className="flex items-center gap-3 border-b border-line px-4 py-3">
                <span className="display grid size-11 shrink-0 place-items-center rounded-xl bg-gold text-2xl text-black">{e.edition}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{e.team}</p>
                  <p className="text-xs uppercase tracking-wider text-gold">{e.ordinal} champions</p>
                </div>
                <span className="shrink-0 text-gold" title={`${e.stars} title${e.stars > 1 ? "s" : ""} at this point`} aria-label={`Title number ${e.stars}`}>
                  {"★".repeat(e.stars)}
                </span>
              </header>
              {photo ? (
                <button
                  type="button"
                  onClick={() => setOpen(first!)}
                  className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-2"
                  aria-label={`View photo: ${photo.label}`}
                >
                  <Image
                    src={photo.src}
                    alt={photo.label}
                    fill
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition duration-500 group-hover:scale-[1.04]"
                  />
                  {e.photos.length > 1 && (
                    <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">
                      +{e.photos.length - 1} photo{e.photos.length > 2 ? "s" : ""}
                    </span>
                  )}
                </button>
              ) : (
                <div className="hex-bg relative grid aspect-[4/3] w-full place-items-center bg-surface-2">
                  <Image src="/brand/wise-sfl-crest-mono.svg" alt="" width={84} height={84} className="opacity-20" />
                  <span className="absolute bottom-3 text-xs text-muted">Photo coming soon</span>
                </div>
              )}
            </article>
          );
        })}

        <Link
          href="/matches"
          className="card hex-bg flex flex-col items-center justify-center gap-2 border-gold/40 p-6 text-center transition hover:border-gold"
        >
          <span className="display text-6xl text-gold">?</span>
          <span className="display text-3xl">Who&rsquo;s next?</span>
          <span className="text-sm text-muted">The {next.ordinal} edition is on now. Follow the fixtures →</span>
        </Link>
      </div>

      {extras.length > 0 && (
        <section className="mt-16">
          <h2 className="display text-3xl">More moments</h2>
          <p className="mt-1 text-sm text-muted">More trophy nights from past editions.</p>
          <div className="mt-6 columns-1 gap-4 sm:columns-2 lg:columns-4 [&>*]:mb-4">
            {extras.map((i) => (
              <button
                key={items[i].src}
                type="button"
                onClick={() => setOpen(i)}
                className="group block w-full break-inside-avoid overflow-hidden rounded-2xl border border-line bg-surface-2"
                aria-label={`View photo: ${items[i].label}`}
              >
                <Image
                  src={items[i].src}
                  alt={items[i].label}
                  width={items[i].width}
                  height={items[i].height}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="h-auto w-full transition duration-500 group-hover:scale-[1.03]"
                />
              </button>
            ))}
          </div>
        </section>
      )}

      {cur && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={cur.label}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={close}
        >
          <figure className="relative max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <Image src={cur.src} alt={cur.label} width={cur.width} height={cur.height} sizes="100vw" className="max-h-[82vh] w-auto rounded-xl object-contain" priority />
            <figcaption className="mt-3 flex items-center justify-between gap-4 text-sm text-white/80">
              <span>{cur.label}</span>
              <span>
                {open! + 1} / {items.length}
              </span>
            </figcaption>
          </figure>
          <button type="button" aria-label="Close" onClick={close} className="absolute right-4 top-4 rounded-full bg-white/10 px-3 py-1.5 text-xl text-white hover:bg-white/20">
            ×
          </button>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 sm:left-6"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 sm:right-6"
          >
            ›
          </button>
        </div>
      )}
    </>
  );
}
