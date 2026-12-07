/**
 * Generates the Wise SFL brand marks as pure-vector SVGs (text converted to outlines).
 * Run: npm run logo
 */
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const root = path.resolve(__dirname, "..");
const out = path.join(root, "public", "brand");
fs.mkdirSync(out, { recursive: true });

const anton = opentype.parse(
  fs.readFileSync(path.join(root, "node_modules/@fontsource/anton/files/anton-latin-400-normal.woff")).buffer as ArrayBuffer,
);

const GOLD = "#FFC21A";
const INK = "#0B0B0E";
const WHITE = "#FFFFFF";

/** Text → SVG path data, centred on cx, baseline at y, with optional tracking and skew. */
function text(str: string, cx: number, y: number, size: number, tracking = 0, skew = 0) {
  const scale = size / anton.unitsPerEm;
  const glyphs = anton.stringToGlyphs(str);
  const widths = glyphs.map((g) => (g.advanceWidth ?? 0) * scale);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (glyphs.length - 1);
  let x = cx - total / 2;
  let d = "";
  glyphs.forEach((g, i) => {
    d += g.getPath(x, y, size).toPathData(2);
    x += widths[i] + tracking;
  });
  if (!skew) return d;
  // apply horizontal skew around baseline y
  const t = Math.tan((skew * Math.PI) / 180);
  return d.replace(/(-?\d*\.?\d+)\s*,?\s*(-?\d*\.?\d+)/g, (_m, a, b) => {
    const px = parseFloat(a), py = parseFloat(b);
    return `${(px - (py - y) * t).toFixed(2)} ${py.toFixed(2)}`;
  });
}

// ---------- Geometry ----------
// Modern shield: flat top, chamfered shoulders, straight flanks, sharp chevron base.
const shield = (inset: number) => {
  const l = 56 + inset, r = 456 - inset, t = 40 + inset;
  const ch = 44 - inset * 0.4; // chamfer
  const flank = 330 - inset * 0.2;
  const tip = 478 - inset * 1.35;
  return `M${l + ch} ${t} H${r - ch} L${r} ${t + ch} V${flank} L256 ${tip} L${l} ${flank} V${t + ch} Z`;
};

// Hexagon texture (football panels / street tiles)
function hexGrid(size: number, w: number, h: number) {
  const hw = Math.sqrt(3) * size;
  let d = "";
  for (let row = -1; row * size * 1.5 < h + size; row++) {
    for (let col = -1; col * hw < w + hw; col++) {
      const cx = col * hw + (row % 2 ? hw / 2 : 0);
      const cy = row * size * 1.5;
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        return `${(cx + size * Math.cos(a)).toFixed(1)} ${(cy + size * Math.sin(a)).toFixed(1)}`;
      });
      d += `M${pts.join(" L")} Z`;
    }
  }
  return d;
}

// Small modern football glyph: circle + centre pentagon + spokes
function ball(cx: number, cy: number, r: number, fg: string, bg: string) {
  const pent = (rr: number, rot = -90) =>
    Array.from({ length: 5 }, (_, k) => {
      const a = ((rot + k * 72) * Math.PI) / 180;
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    });
  const inner = pent(r * 0.38);
  const outer = pent(r * 0.98);
  const spokes = inner.map(([x, y], i) => `M${x.toFixed(1)} ${y.toFixed(1)} L${outer[i][0].toFixed(1)} ${outer[i][1].toFixed(1)}`).join(" ");
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${bg}" stroke="${fg}" stroke-width="${r * 0.14}"/>
  <path d="M${inner.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z" fill="${fg}"/>
  <path d="${spokes}" stroke="${fg}" stroke-width="${r * 0.12}" stroke-linecap="round"/>`;
}

// ---------- Primary crest ----------
function crest({ mono = false }: { mono?: boolean } = {}) {
  const gold = mono ? WHITE : GOLD;
  const ink = mono ? "#000" : INK;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Wise SFL — Street Football League">
  <defs>
    <clipPath id="inner"><path d="${shield(16)}"/></clipPath>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".10"/>
      <stop offset=".55" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <path d="${shield(0)}" fill="${gold}"/>
  <path d="${shield(16)}" fill="${ink}"/>
  <g clip-path="url(#inner)">
    <path d="${hexGrid(26, 512, 512)}" fill="none" stroke="#fff" stroke-opacity=".06" stroke-width="2"/>
    <!-- speed slash -->
    <path d="M300 40 L420 40 L250 520 L130 520 Z" fill="${gold}" opacity=".10"/>
    <path d="${shield(16)}" fill="url(#sheen)"/>
  </g>
  <!-- WISE -->
  <path d="${text("WISE", 256, 142, 58, 14)}" fill="${gold}"/>
  <rect x="150" y="118" width="40" height="5" fill="${gold}"/>
  <rect x="322" y="118" width="40" height="5" fill="${gold}"/>
  <!-- SFL monogram -->
  <path d="${text("SFL", 262, 318, 178, 6, 9)}" fill="${WHITE}"/>
  <!-- banner -->
  <path d="M86 336 H426 L414 376 H98 Z" fill="${gold}"/>
  <path d="${text("STREET FOOTBALL LEAGUE", 256, 367, 30, 2.4)}" fill="${ink}"/>
  ${ball(256, 418, 21, gold, ink)}
</svg>`;
}

// ---------- Compact mark (favicon / avatar) ----------
function mark() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Wise SFL">
  <rect width="512" height="512" rx="112" fill="${INK}"/>
  <path d="M330 0 L450 0 L250 512 L130 512 Z" fill="${GOLD}" opacity=".14"/>
  <path d="${text("SFL", 262, 352, 250, 6, 9)}" fill="${WHITE}"/>
  <rect x="96" y="388" width="320" height="22" rx="4" fill="${GOLD}"/>
</svg>`;
}

// ---------- Horizontal lockup (dark backgrounds) ----------
function lockup(onLight = false) {
  const fg = onLight ? INK : WHITE;
  const sub = onLight ? "#55555F" : "#A1A1AA";
  // re-use the crest scaled into the left slot
  const crestInner = crest().replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "").replace(/id="(inner|sheen)"/g, 'id="l-$1"').replace(/url\(#(inner|sheen)\)/g, "url(#l-$1)");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 300" role="img" aria-label="Wise SFL — Street Football League">
  <g transform="translate(-6 0) scale(0.586)">${crestInner}</g>
  <g transform="translate(320 0)">
    <path d="${leftText("WISE SFL", 0, 178, 150, 6, 6)}" fill="${fg}"/>
    <rect x="0" y="204" width="90" height="10" fill="${GOLD}"/>
    <path d="${leftText("STREET FOOTBALL LEAGUE · HALIFAX", 110, 218, 34, 3)}" fill="${sub}"/>
  </g>
</svg>`;
}

function leftText(str: string, x: number, y: number, size: number, tracking = 0, skew = 0) {
  const scale = size / anton.unitsPerEm;
  const w = anton.stringToGlyphs(str).reduce((a, g) => a + (g.advanceWidth ?? 0) * scale, 0) + tracking * (str.length - 1);
  return text(str, x + w / 2, y, size, tracking, skew);
}

fs.writeFileSync(path.join(out, "wise-sfl-crest.svg"), crest());
fs.writeFileSync(path.join(out, "wise-sfl-crest-mono.svg"), crest({ mono: true }));
fs.writeFileSync(path.join(out, "wise-sfl-mark.svg"), mark());
fs.writeFileSync(path.join(out, "wise-sfl-lockup-dark.svg"), lockup(false));
fs.writeFileSync(path.join(out, "wise-sfl-lockup-light.svg"), lockup(true));
console.log("Brand assets written to public/brand/");
