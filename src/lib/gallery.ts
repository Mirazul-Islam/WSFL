/**
 * Champions photo gallery (files in public/gallery).
 *
 * `edition` links a photo to a past champion in CHAMPIONS (league.ts). Photos were matched to editions using the
 * "Champions History" poster; ones marked `unsure` are a best guess. Photos with no edition appear under
 * "More moments".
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
  p(3, 1284, 828, { edition: 2, unsure: true }), // white kits, seated with the trophy
  p(10, 1278, 998, { edition: 3 }), // lifting the trophy
  p(2, 986, 714, { edition: 3 }), // same squad with the Wise Group banner
  p(9, 1284, 893, { edition: 4 }), // black and gold kits, "Champions #1"
  p(6, 1284, 934, { edition: 5 }), // white kits with green crests, Field 3
  p(12, 1284, 1376, { edition: 7 }), // "7th SFL Champions"
  p(7, 1284, 685, { edition: 8, unsure: true }), // arms up with the cup
  p(11, 1284, 1111, { edition: 6, unsure: true }), // collage with the Wise Group sign, Field 2
  p(1, 1284, 795, { edition: 9, unsure: true }), // teal SFL kits, three stars (Trap House's third title)
  p(4, 993, 1261, { edition: 12 }), // red kits in the locker room (confirmed)
  p(5, 1284, 729, { edition: 11, unsure: true }), // black jackets, gold-ball trophy
  p(13, 1284, 718, { edition: 10, unsure: true }), // pink SFL kits
];
