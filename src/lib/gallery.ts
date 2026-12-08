/**
 * Champions photo gallery (files in public/gallery).
 *
 * `edition` links a photo to a past champion in CHAMPIONS (league.ts). Order confirmed by the league from its
 * photo album. Photos with no edition (such as the collage) appear under "More moments".
 */
export type GalleryPhoto = { src: string; width: number; height: number; edition?: number; unsure?: boolean };

const p = (n: number, width: number, height: number, extra: Partial<GalleryPhoto> = {}): GalleryPhoto => ({
  src: `/gallery/champions-${String(n).padStart(2, "0")}.jpg`,
  width,
  height,
  ...extra,
});

export const GALLERY: GalleryPhoto[] = [
  p(8, 1284, 1198, { edition: 1 }), // orange bibs, Field 1
  p(3, 1284, 828, { edition: 2 }), // white kits, seated with the trophy
  p(7, 1284, 685, { edition: 3 }), // yellow-black shirt, arms up with the cup
  p(9, 1284, 893, { edition: 4 }), // black and gold kits, "Champions #1"
  p(10, 1278, 998, { edition: 5 }), // lifting the trophy
  p(5, 1284, 729, { edition: 6 }), // black jackets, gold-ball trophy
  p(12, 1284, 1376, { edition: 7 }), // "7th SFL Champions"
  p(13, 1284, 718, { edition: 8 }), // pink SFL kits
  p(1, 1284, 795, { edition: 9 }), // teal SFL kits, three stars
  p(2, 986, 714, { edition: 10 }), // Wise Group banner
  p(6, 1284, 934, { edition: 11 }), // white kits with green crests, Field 3
  p(4, 993, 1261, { edition: 12 }), // red kits in the locker room
  p(11, 1284, 1111), // collage with the Wise Group sign
];
