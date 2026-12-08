/**
 * Champions photo gallery (files in public/gallery).
 * Set `edition` (1–12) on each photo once the order is confirmed; the caption then names the champion from CHAMPIONS.
 */
export type GalleryPhoto = { src: string; width: number; height: number; edition?: number; caption?: string };

const p = (n: number, width: number, height: number, extra: Partial<GalleryPhoto> = {}): GalleryPhoto => ({
  src: `/gallery/champions-${String(n).padStart(2, "0")}.jpg`,
  width,
  height,
  ...extra,
});

export const GALLERY: GalleryPhoto[] = [
  p(1, 1284, 795),
  p(2, 986, 714),
  p(3, 1284, 828),
  p(4, 993, 1261),
  p(5, 1284, 729),
  p(6, 1284, 934),
  p(7, 1284, 685),
  p(8, 1284, 1198),
  p(9, 1284, 893),
  p(10, 1278, 998),
  p(11, 1284, 1111),
  p(12, 1284, 1376),
  p(13, 1284, 718),
];
