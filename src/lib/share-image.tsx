import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { imageUrl, imageUrlSql } from "@/db/image-column";
import { teams, type Team } from "@/db/schema";
import { CURRENT_EDITION, LEAGUE, siteUrl } from "@/lib/league";
import { contrastText, initials } from "@/lib/utils";

/**
 * Building blocks for the Instagram graphics (rendered with next/og).
 * Layout rules of the renderer: every element with more than one child needs display:flex; no CSS grid.
 */

export type Format = "story" | "post";
export const SIZES: Record<Format, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  post: { width: 1080, height: 1350 },
};
export const parseFormat = (v: string | null): Format => (v === "post" ? "post" : "story");

export const GOLD = "#FFC21A";
export const INK = "#08080A";
export const MUTED = "#A1A1AA";
export const LINE = "rgba(255,255,255,0.10)";

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

let assets: Promise<{ fonts: { name: string; data: Buffer; weight: 400 | 500 | 700 }[]; crest: string }> | null = null;
function loadAssets() {
  assets ??= (async () => {
    const dir = path.join(process.cwd(), "src", "assets", "fonts");
    const [anton, inter500, inter700, crest] = await Promise.all([
      readFile(path.join(dir, "anton-400.woff")),
      readFile(path.join(dir, "inter-500.woff")),
      readFile(path.join(dir, "inter-700.woff")),
      readFile(path.join(process.cwd(), "public", "brand", "wise-sfl-crest-1024.png")),
    ]);
    return {
      fonts: [
        { name: "Anton", data: anton, weight: 400 as const },
        { name: "Inter", data: inter500, weight: 500 as const },
        { name: "Inter", data: inter700, weight: 700 as const },
      ],
      crest: `data:image/png;base64,${crest.toString("base64")}`,
    };
  })();
  return assets;
}

/** Team logos reach pages as /img/… URLs (see db/image-column.ts); the image renderer needs the image itself. */
const logoData = new Map<string, string>();
async function loadLogos() {
  try {
    // Only download the logos when one we haven't loaded yet appears (they change very rarely).
    const urls = await db.select({ url: imageUrlSql(teams.logo) }).from(teams).where(isNotNull(teams.logo));
    if (urls.every((u) => !u.url || logoData.has(u.url))) return;
    const res = (await db.execute(sql`SELECT logo FROM teams WHERE logo IS NOT NULL`)) as unknown as { rows: { logo: string }[] };
    for (const r of res.rows) {
      const url = imageUrl(r.logo);
      if (url) logoData.set(url, r.logo);
    }
  } catch {
    /* fall back to generated crests */
  }
}

export async function render(format: Format, node: (crest: string) => React.ReactElement, filename: string) {
  const [{ fonts, crest }] = await Promise.all([loadAssets(), loadLogos()]);
  return new ImageResponse(node(crest), {
    ...SIZES[format],
    fonts: fonts.map((f) => ({ name: f.name, data: f.data, weight: f.weight, style: "normal" as const })),
    headers: { "Cache-Control": "no-store", "Content-Disposition": `inline; filename="${filename}"` },
  });
}

/** Display text in Anton. */
export const display = (size: number, color = "#fff"): React.CSSProperties => ({ fontFamily: "Anton", fontSize: size, lineHeight: 0.95, color, textTransform: "uppercase" });

/** Page frame: dark stadium background, floodlight glow, crest header and footer. */
export function Frame({
  format,
  crest,
  season,
  eyebrow,
  title,
  children,
}: {
  format: Format;
  crest: string;
  season: string;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  const story = format === "story";
  const host = siteUrl().replace(/^https?:\/\//, "");
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: INK,
        backgroundImage:
          "radial-gradient(ellipse 70% 40% at 50% 105%, rgba(255,194,26,0.30), transparent 70%), radial-gradient(ellipse 50% 35% at 12% -5%, rgba(255,240,200,0.16), transparent 70%), radial-gradient(ellipse 50% 35% at 88% -5%, rgba(255,240,200,0.16), transparent 70%)",
        color: "#fff",
        fontFamily: "Inter",
        padding: story ? "90px 70px 70px" : "60px 64px 52px",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <img src={crest} width={story ? 112 : 92} height={story ? 112 : 92} alt="" />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", ...display(story ? 54 : 46) }}>
            WISE&nbsp;<span style={{ color: GOLD }}>SFL</span>
          </div>
          <div style={{ display: "flex", fontSize: story ? 22 : 19, fontWeight: 700, letterSpacing: 4, color: GOLD, textTransform: "uppercase" }}>
            {ordinal(CURRENT_EDITION)} edition · {season}
          </div>
        </div>
      </div>

      {/* Title */}
      <div style={{ display: "flex", flexDirection: "column", marginTop: story ? 90 : 44 }}>
        <div style={{ display: "flex", fontSize: story ? 28 : 24, fontWeight: 700, letterSpacing: 8, color: GOLD, textTransform: "uppercase" }}>{eyebrow}</div>
        <div style={{ display: "flex", ...display(story ? 132 : 104), marginTop: 14 }}>{title}</div>
        <div style={{ display: "flex", width: 140, height: 8, marginTop: 26, background: `linear-gradient(90deg, ${GOLD}, rgba(255,194,26,0))` }} />
      </div>

      {/* Body */}
      <div style={{ display: "flex", flexDirection: "column", flex: 1, marginTop: story ? 70 : 40 }}>{children}</div>

      {/* Footer */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `2px solid ${LINE}`, paddingTop: 28, fontSize: story ? 26 : 22, color: MUTED }}>
        <div style={{ display: "flex", fontWeight: 700 }}>
          {LEAGUE.venue} · Halifax
        </div>
        <div style={{ display: "flex", gap: 22, fontWeight: 700 }}>
          <span style={{ color: "#fff" }}>{host}</span>
          <span style={{ color: GOLD }}>@{LEAGUE.instagram}</span>
        </div>
      </div>
    </div>
  );
}

type BadgeTeam = Pick<Team, "name" | "shortName" | "primaryColor" | "secondaryColor" | "logo"> | null | undefined;

/** Team crest: uploaded logo, otherwise the generated shield in the team's colours (same design as the site). */
export function Badge({ team, size }: { team: BadgeTeam; size: number }) {
  if (!team)
    return (
      <div
        style={{
          display: "flex",
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: size * 0.18,
          border: "3px dashed rgba(255,255,255,0.25)",
          color: "rgba(255,255,255,0.5)",
          ...display(size * 0.4, "rgba(255,255,255,0.5)"),
        }}
      >
        ?
      </div>
    );
  const logo = team.logo?.startsWith("/img/") ? logoData.get(team.logo) : team.logo;
  if (logo && !logo.startsWith("data:image/webp")) return <img src={logo} width={size} height={size} style={{ objectFit: "contain" }} alt="" />;
  const label = (team.shortName || initials(team.name)).slice(0, 3);
  const h = size * 1.1;
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: h }}>
      <svg width={size} height={h} viewBox="0 0 40 44">
        <path d="M6 2h28l4 4v20L20 42 2 26V6z" fill={team.primaryColor} />
        <path d="M6 2h28l4 4v20L20 42 2 26V6z" fill="none" stroke={team.secondaryColor} strokeOpacity="0.7" strokeWidth="2.2" />
        <path d="M2 20 38 8v6L2 26z" fill={team.secondaryColor} opacity="0.22" />
      </svg>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: size,
          height: h * 0.82,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...display(size * (label.length > 2 ? 0.27 : 0.32), contrastText(team.primaryColor)),
        }}
      >
        {label}
      </div>
    </div>
  );
}
