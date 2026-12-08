import type { Metadata } from "next";
import Link from "next/link";
import { GalleryGrid } from "@/components/gallery-grid";
import { PageHeader } from "@/components/page-header";
import { GALLERY } from "@/lib/gallery";
import { CHAMPIONS, CURRENT_EDITION, LEAGUE } from "@/lib/league";

export const metadata: Metadata = { title: "Gallery", description: "Past Wise SFL champions, edition by edition." };

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

export default function GalleryPage() {
  const items = GALLERY.map((g) => {
    const champ = g.edition ? CHAMPIONS.find((c) => c.edition === g.edition) : undefined;
    const label = g.caption ?? (champ ? `${ordinal(champ.edition)} SFL champions · ${champ.team}` : "SFL champions");
    return { src: g.src, width: g.width, height: g.height, label };
  });

  return (
    <>
      <PageHeader eyebrow="Hall of champions" title={<>The <span className="text-gold">gallery</span></>}>
        {CHAMPIONS.length} editions of trophies, medals and celebrations at the {LEAGUE.venue}. Who lifts the {ordinal(CURRENT_EDITION)}?
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <GalleryGrid items={items} />
        <p className="mt-8 text-center text-sm text-muted">
          See every winner on the <Link href="/about" className="text-gold">About page</Link>.
        </p>
      </div>
    </>
  );
}
