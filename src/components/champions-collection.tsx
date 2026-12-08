"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Countdown } from "@/components/countdown";
import { HoloCard } from "@/components/holo-card";
import { cn } from "@/lib/utils";

export type GalleryItem = { src: string; width: number; height: number; edition?: number; team?: string; label: string };
export type EditionCard = { edition: number; ordinal: string; team: string; stars: number; photos: number[] };
export type NextEdition = { edition: number; ordinal: string; finalLabel?: string; finalAt?: string };

/** The champions "card collection": one holographic card per final, a mystery card for the current edition, and a full-screen viewer. */
export function ChampionsCollection({ items, editions, next }: { items: GalleryItem[]; editions: EditionCard[]; next: NextEdition }) {
  const [open, setOpen] = useState<number | null>(null);
  const extras = items.flatMap((it, i) => (it.edition ? [] : [i]));

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {editions.map((e) => (
          <ChampionCard key={e.edition} card={e} items={items} onOpen={setOpen} />
        ))}
        <MysteryCard next={next} />
      </div>
      {extras.length > 0 && (
        <div className="reveal mt-16">
          <h3 className="display text-3xl">More moments</h3>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {extras.map((i) => (
              <button
                key={items[i].src}
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`View photo: ${items[i].label}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-surface-2"
              >
                <Image src={items[i].src} alt={items[i].label} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" />
              </button>
            ))}
          </div>
        </div>
      )}
      {open !== null && <Viewer items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}

function ChampionCard({ card, items, onOpen }: { card: EditionCard; items: GalleryItem[]; onOpen: (i: number) => void }) {
  const first = card.photos[0];
  const photo = first === undefined ? null : items[first];
  return (
    <div className="reveal">
      <HoloCard className="gold-frame rounded-[22px] p-[2px]">
        <div className="relative overflow-hidden rounded-[20px] bg-[#0c0c10]">
          <button
            type="button"
            disabled={!photo}
            onClick={() => first !== undefined && onOpen(first)}
            className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-2 text-left"
            aria-label={photo ? `View photo: ${photo.label}` : undefined}
          >
            {photo ? (
              <Image
                src={photo.src}
                alt={photo.label}
                fill
                sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="object-cover"
              />
            ) : (
              <div className="hex-bg absolute inset-0" />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-[#0c0c10]" />
            <span className="outline-num display absolute left-3 top-1 text-7xl drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
              {String(card.edition).padStart(2, "0")}
            </span>
            <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2 py-0.5 text-sm tracking-widest text-gold backdrop-blur" aria-label={`Title number ${card.stars} for this club`}>
              {"★".repeat(card.stars)}
            </span>
            {card.photos.length > 1 && (
              <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                +{card.photos.length - 1} photo{card.photos.length > 2 ? "s" : ""}
              </span>
            )}
          </button>
          <div className="relative px-4 pb-4 pt-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">{card.ordinal} edition · Champions</p>
            <p className="display mt-1 truncate text-[1.75rem]">{card.team}</p>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] uppercase tracking-wider text-subtle">
              <span>Wise SFL</span>
              <span>{card.stars === 1 ? "First title" : `Title no. ${card.stars}`}</span>
            </div>
          </div>
        </div>
      </HoloCard>
    </div>
  );
}

function MysteryCard({ next }: { next: NextEdition }) {
  return (
    <div className="reveal sm:col-span-2 lg:col-span-3 xl:col-span-4">
      <div className="gold-frame rounded-[26px] p-[2px] shadow-[0_40px_120px_-50px_rgba(255,194,26,0.6)]">
        <div className="card-back shimmer flex flex-col items-center gap-8 rounded-[24px] px-6 py-10 text-center md:flex-row md:justify-between md:px-12 md:text-left">
          <div className="flex flex-col items-center gap-6 md:flex-row">
            <span className="outline-num display text-[8rem] leading-[0.8] md:text-[10rem]">{next.edition}</span>
            <div>
              <p className="eyebrow">The {next.ordinal} edition · Card not yet printed</p>
              <p className="display mt-2 text-5xl md:text-6xl">
                Who&rsquo;s <span className="foil-text">next?</span>
              </p>
              <p className="mt-3 max-w-md text-sm text-muted">
                The {next.ordinal} champions will be crowned{next.finalLabel ? ` on ${next.finalLabel}` : " at the final"}. Their card goes right here.
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center gap-4">
            {next.finalAt && <Countdown to={next.finalAt} />}
            <Link href="/matches" className="btn-gold">
              Follow the race →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function Viewer({ items, index, onIndex, onClose }: { items: GalleryItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const step = useCallback((d: number) => onIndex((index + d + items.length) % items.length), [index, items.length, onIndex]);
  const touchX = useRef<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const cur = items[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, step]);

  useEffect(() => {
    strip.current?.querySelector<HTMLElement>(`[data-i="${index}"]`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [index]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={cur.label}
      className="fixed inset-0 z-50 flex flex-col bg-black"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <Image key={`bg-${cur.src}`} src={cur.src} alt="" fill sizes="40vw" className="scale-110 object-cover opacity-35 blur-3xl" aria-hidden />
      <div className="relative z-10 flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          {cur.edition ? <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">{cur.label.split(" · ")[0]}</p> : null}
          <p className="display truncate text-2xl">{cur.team ?? cur.label}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm tabular-nums text-white/70">
            {index + 1} / {items.length}
          </span>
          <button type="button" aria-label="Close" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-white/10 text-xl text-white hover:bg-white/20">
            ×
          </button>
        </div>
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-2 sm:px-20" onClick={onClose}>
        <Image
          key={cur.src}
          src={cur.src}
          alt={cur.label}
          width={cur.width}
          height={cur.height}
          sizes="100vw"
          priority
          onClick={(e) => e.stopPropagation()}
          className="max-h-full w-auto rounded-xl object-contain shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] animate-[reveal_.35s_ease-out]"
        />
        <button type="button" aria-label="Previous photo" onClick={(e) => (e.stopPropagation(), step(-1))} className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 sm:block sm:left-6">
          ‹
        </button>
        <button type="button" aria-label="Next photo" onClick={(e) => (e.stopPropagation(), step(1))} className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 sm:block sm:right-6">
          ›
        </button>
      </div>

      <div ref={strip} className="no-scrollbar relative z-10 flex gap-2 overflow-x-auto px-4 py-4 sm:justify-center">
        {items.map((it, i) => (
          <button
            key={it.src}
            data-i={i}
            type="button"
            onClick={() => onIndex(i)}
            aria-label={`Photo ${i + 1}: ${it.label}`}
            className={cn(
              "relative h-14 w-20 shrink-0 overflow-hidden rounded-lg ring-2 transition",
              i === index ? "ring-gold opacity-100" : "ring-transparent opacity-50 hover:opacity-90",
            )}
          >
            <Image src={it.src} alt="" fill sizes="80px" className="object-cover" />
            {it.edition && <span className="absolute bottom-0.5 left-1 font-display text-xs text-white drop-shadow">{it.edition}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
