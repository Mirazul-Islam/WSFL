import { getActiveSeason, getStandings } from "@/lib/queries";
import { Badge, Frame, GOLD, LINE, MUTED, display, parseFormat, render } from "@/lib/share-image";
import { formatDay } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Group tables graphic (top two of each group go through). ?format=story|post */
export async function GET(req: Request) {
  const format = parseFormat(new URL(req.url).searchParams.get("format"));
  const season = await getActiveSeason();
  if (!season) return new Response("No season", { status: 404 });
  const tables = (await getStandings(season.id)).filter((t) => t.rows.length);
  if (!tables.length) return new Response("No tables", { status: 404 });

  const story = format === "story";
  const rows = tables.reduce((n, t) => n + t.rows.length, 0);
  const avail = (story ? 1080 : 720) - tables.length * (story ? 110 : 80);
  const rowH = Math.max(46, Math.min(story ? 96 : 72, Math.floor(avail / rows)));
  const font = Math.round(rowH * 0.4);
  const badge = Math.round(rowH * 0.62);
  const col = (w: number, color = MUTED): React.CSSProperties => ({ display: "flex", width: w, justifyContent: "center", color });

  return render(
    format,
    (crest) => (
      <Frame format={format} crest={crest} season={season.label || season.name} eyebrow={`Standings · ${formatDay(new Date())}`} title="The table">
        <div style={{ display: "flex", flexDirection: "column", gap: story ? 40 : 22 }}>
          {tables.map(({ group, rows }) => (
            <div key={group.id} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: 10, borderBottom: `2px solid ${LINE}`, fontSize: Math.round(font * 0.62), fontWeight: 700, letterSpacing: 2, color: MUTED }}>
                <div style={{ display: "flex", flex: 1, ...display(story ? 50 : 40, GOLD) }}>{group.id === 0 ? group.name : `Group ${group.name}`}</div>
                <div style={col(80)}>P</div>
                <div style={col(80)}>GD</div>
                <div style={col(100)}>PTS</div>
              </div>
              {rows.map((r, i) => {
                const q = group.id !== 0 && i < 2;
                return (
                  <div key={r.team.id} style={{ display: "flex", alignItems: "center", height: rowH, borderBottom: `1px solid ${LINE}`, fontSize: font, fontWeight: 700 }}>
                    <div style={{ display: "flex", width: 8, height: rowH * 0.6, borderRadius: 4, background: q ? GOLD : "transparent", marginRight: 18 }} />
                    <div style={{ display: "flex", width: 44, color: q ? "#fff" : MUTED }}>{i + 1}</div>
                    <div style={{ display: "flex", width: badge + 18 }}>
                      <Badge team={r.team} size={badge * 0.9} />
                    </div>
                    <div style={{ display: "flex", flex: 1, color: "#fff" }}>{r.team.name}</div>
                    <div style={col(80)}>{r.played}</div>
                    <div style={col(80)}>{r.gd > 0 ? `+${r.gd}` : r.gd}</div>
                    <div style={{ ...col(100, "#fff"), ...display(Math.round(font * 1.25), q ? GOLD : "#fff") }}>{r.points}</div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flex: 1 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 26, fontSize: story ? 26 : 22, fontWeight: 700, color: MUTED }}>
          <div style={{ display: "flex", width: 8, height: 30, borderRadius: 4, background: GOLD }} />
          Top two in each group reach the semi-finals
        </div>
      </Frame>
    ),
    `wsfl-table-${format}.png`,
  );
}
