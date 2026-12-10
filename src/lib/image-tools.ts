/**
 * Browser-side image clean-up for uploads (runs in the captain's / referee's / admin's browser, so the
 * server only ever stores a small, tidy image).
 *
 * Logos: transparent logos are trimmed and centred; logos on a plain background get that background
 * removed; anything else (a photo, a busy picture) is cropped into a circle with a ring in the team colour.
 * Every logo comes out as the same square, so crests line up across the site.
 * Photos: a square crop the user positions themselves (drag + zoom).
 */

export type LogoKind = "transparent" | "solid" | "photo";
export type Backing = "none" | "white" | "team";

export function readImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read that image. Try a JPG or PNG."));
    };
    img.src = url;
  });
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** The image on a canvas, at most `max` px on its long side. */
export function toCanvas(img: CanvasImageSource & { width: number; height: number }, max = 1024) {
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = canvas(img.width * s, img.height * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

const dist = (d: Uint8ClampedArray, i: number, bg: number[]) =>
  Math.sqrt((d[i] - bg[0]) ** 2 + (d[i + 1] - bg[1]) ** 2 + (d[i + 2] - bg[2]) ** 2);

function borderIndexes(w: number, h: number) {
  const out: number[] = [];
  for (let x = 0; x < w; x++) out.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) out.push(y * w, y * w + w - 1);
  return out;
}

/** What sort of logo this is: already transparent, on a plain background, or a photo-like picture. */
export function analyse(c: HTMLCanvasElement): { kind: LogoKind; bg: number[] } {
  const { width: w, height: h } = c;
  const d = c.getContext("2d")!.getImageData(0, 0, w, h).data;
  const border = borderIndexes(w, h);
  const clear = border.filter((p) => d[p * 4 + 3] < 200).length;
  if (clear / border.length > 0.1) return { kind: "transparent", bg: [0, 0, 0] };
  // Median border colour, then how much of the border is close to it.
  const ch = [0, 1, 2].map((k) => border.map((p) => d[p * 4 + k]).sort((a, b) => a - b)[border.length >> 1]);
  const near = border.filter((p) => dist(d, p * 4, ch) < 40).length;
  return { kind: near / border.length > 0.85 ? "solid" : "photo", bg: ch };
}

/** Removes a plain background that touches the edges (flood fill, so white inside the crest stays). */
export function removeBackground(src: HTMLCanvasElement, bg: number[], tol = 42) {
  const c = canvas(src.width, src.height);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(src, 0, 0);
  const { width: w, height: h } = c;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0,
    tail = 0;
  for (const p of borderIndexes(w, h)) {
    if (!seen[p] && dist(d, p * 4, bg) < tol) {
      seen[p] = 1;
      queue[tail++] = p;
    }
  }
  while (head < tail) {
    const p = queue[head++];
    d[p * 4 + 3] = 0;
    const x = p % w,
      y = (p / w) | 0;
    for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
      if (q >= 0 && !seen[q] && dist(d, q * 4, bg) < tol) {
        seen[q] = 1;
        queue[tail++] = q;
      }
    }
  }
  // Soften the edge: pixels next to the removed area that are still close to the background fade out.
  for (let p = 0; p < w * h; p++) {
    if (seen[p]) continue;
    const x = p % w,
      y = (p / w) | 0;
    const edge = (x > 0 && seen[p - 1]) || (x < w - 1 && seen[p + 1]) || (y > 0 && seen[p - w]) || (y < h - 1 && seen[p + w]);
    if (!edge) continue;
    const k = Math.min(1, Math.max(0, (dist(d, p * 4, bg) - tol) / tol));
    d[p * 4 + 3] = Math.round(d[p * 4 + 3] * (0.35 + 0.65 * k));
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Crops away fully transparent margins. */
export function trim(src: HTMLCanvasElement) {
  const { width: w, height: h } = src;
  const d = src.getContext("2d")!.getImageData(0, 0, w, h).data;
  let x0 = w,
    y0 = h,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return src;
  const c = canvas(x1 - x0 + 1, y1 - y0 + 1);
  c.getContext("2d")!.drawImage(src, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  return c;
}

/** True when the visible part of the logo is mostly dark (it would disappear on the site's dark background). */
export function mostlyDark(src: HTMLCanvasElement) {
  const d = src.getContext("2d")!.getImageData(0, 0, src.width, src.height).data;
  let sum = 0,
    n = 0;
  for (let i = 0; i < d.length; i += 16)
    if (d[i + 3] > 128) {
      sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      n++;
    }
  return n > 0 && sum / n < 70;
}

/** A trimmed logo, centred in a square, optionally on a white or team-colour disc. `scale` 0.6–1. */
export function renderLogo(src: HTMLCanvasElement, opts: { size: number; scale: number; backing: Backing; color: string }) {
  const S = opts.size;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  if (opts.backing !== "none") {
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = opts.backing === "white" ? "#ffffff" : opts.color;
    ctx.fill();
  }
  const box = S * (opts.backing === "none" ? 0.94 : 0.66) * opts.scale;
  const k = box / Math.max(src.width, src.height);
  const w = src.width * k,
    h = src.height * k;
  ctx.drawImage(src, (S - w) / 2, (S - h) / 2, w, h);
  return c;
}

export type Frame = { zoom: number; x: number; y: number }; // x / y: offset as a fraction of the output size

/** Largest offset (fraction of the output) that still keeps the frame covered by the picture. */
export function maxOffset(src: { width: number; height: number }, zoom: number) {
  const s = zoom / Math.min(src.width, src.height);
  return { x: Math.max(0, (src.width * s - 1) / 2), y: Math.max(0, (src.height * s - 1) / 2) };
}

/** A square crop of the picture (cover), positioned by `frame`; `ring` draws a circular crest instead. */
export function renderCrop(src: CanvasImageSource & { width: number; height: number }, frame: Frame, size: number, ring?: string) {
  const c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  const s = (size * frame.zoom) / Math.min(src.width, src.height);
  const w = src.width * s,
    h = src.height * s;
  if (ring) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.clip();
  }
  ctx.drawImage(src, (size - w) / 2 + frame.x * size, (size - h) / 2 + frame.y * size, w, h);
  if (ring) {
    ctx.restore();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - size * 0.025, 0, Math.PI * 2);
    ctx.lineWidth = size * 0.05;
    ctx.strokeStyle = ring;
    ctx.stroke();
  }
  return c;
}

/** Encodes, stepping the size down until it fits `maxKb` (what the server accepts). */
export function encode(c: HTMLCanvasElement, type: "image/png" | "image/jpeg", maxKb: number) {
  let cur = c;
  for (;;) {
    const url = cur.toDataURL(type, 0.86);
    if (url.length < maxKb * 1024 * 1.3 || cur.width <= 160) return url;
    cur = toCanvas(cur, Math.round(cur.width * 0.8));
  }
}
