import { getActiveSeason, getMatches } from "@/lib/queries";
import { Badge, Frame, GOLD, LINE, MUTED, display, parseFormat, render } from "@/lib/share-image";
import { STAGE_LABEL } from "@/lib/league";
import { formatDay, kickoffTime, localToUtc, matchdayKey } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Matchday fixtures graphic. ?night=YYYY-MM-DD (defaults to the next matchday) &format=story|post */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const format = parseFormat(url.searchParams.get("format"));
  const season = await getActiveSeason();
  if (!season) return new Response("No season", { status: 404 });
  const all = (await getMatches(season.id)).filter((m) => m.kickoffAt && m.status !== "cancelled");
  const today = matchdayKey(new Date());
  const night =
    url.searchParams.get("night") ??
    all.map((m) => matchdayKey(m.kickoffAt!)).find((k) => k >= today) ??
    (all.length ? matchdayKey(all[all.length - 1].kickoffAt!) : today);
  const list = all.filter((m) => matchdayKey(m.kickoffAt!) === night);
  if (!list.length) return new Response("No matches that night", { status: 404 });

  const story = format === "story";
  const n = list.length;
  // Few matches → big "versus" cards (badges over names); many → compact rows. Heights fit the body.
  const avail = (story ? 1060 : 690) - (n - 1) * 16;
  const rowH = Math.min(story ? 400 : 320, Math.floor(avail / n));
  const tall = rowH >= (story ? 230 : 200);
  const badge = Math.round(tall ? rowH * 0.42 : rowH * 0.5);
  const nameSize = Math.round(tall ? Math.min(rowH * 0.13, 44) : Math.min(rowH * 0.24, 40));
  const timeSize = Math.round(tall ? Math.min(rowH * 0.2, 64) : Math.min(rowH * 0.26, 52));
  const title = night === today ? "Tonight" : formatDay(localToUtc(night, "12:00")).split(",")[0];
  const sub = formatDay(localToUtc(night, "12:00"));
  const teamName = (t: (typeof list)[number]["homeTeam"], label: string | null) => t?.name ?? label ?? "TBD";

  return render(
    format,
    (crest) => (
      <Frame format={format} crest={crest} season={season.label || season.name} eyebrow={`Matchday · ${sub}`} title={title}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1, justifyContent: n <= 2 ? "center" : "flex-start" }}>
          {list.map((m) => {
            const stage = m.stage === "group" ? (m.groupName ? `Group ${m.groupName}` : "Group stage") : STAGE_LABEL[m.stage] ?? m.stage;
            const meta = [m.field, stage].filter(Boolean).join(" · ");
            const card: React.CSSProperties = {
              display: "flex",
              alignItems: "center",
              height: rowH,
              borderRadius: 28,
              border: `2px solid ${LINE}`,
              background: "linear-gradient(180deg, rgba(255,255,255,0.07), rgba(255,255,255,0.02))",
              padding: tall ? "0 24px" : "0 32px",
              gap: 24,
            };
            if (tall) {
              const Side = ({ t, label }: { t: typeof m.homeTeam; label: string | null }) => (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, gap: 18 }}>
                  <Badge team={t} size={badge} />
                  <div style={{ display: "flex", textAlign: "center", justifyContent: "center", ...display(nameSize) }}>{teamName(t, label)}</div>
                </div>
              );
              return (
                <div key={m.id} style={{ ...card, justifyContent: "space-between" }}>
                  <Side t={m.homeTeam} label={m.homeLabel} />
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 250, gap: 12 }}>
                    <div style={{ display: "flex", ...display(timeSize, GOLD) }}>{kickoffTime(m)}</div>
                    <div style={{ display: "flex", fontSize: 22, fontWeight: 700, color: MUTED, letterSpacing: 3, textTransform: "uppercase", textAlign: "center" }}>{meta}</div>
                  </div>
                  <Side t={m.awayTeam} label={m.awayLabel} />
                </div>
              );
            }
            return (
              <div key={m.id} style={card}>
                <div style={{ display: "flex", flexDirection: "column", width: story ? 190 : 170, gap: 6 }}>
                  <div style={{ display: "flex", ...display(timeSize, GOLD) }}>{kickoffTime(m)}</div>
                  <div style={{ display: "flex", flexDirection: "column", fontSize: Math.min(18, Math.round(rowH * 0.15)), fontWeight: 700, color: MUTED, letterSpacing: 2, textTransform: "uppercase" }}>
                    {m.field && <span>{m.field}</span>}
                    <span>{stage}</span>
                  </div>
                </div>
                <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 16 }}>
                  <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 16 }}>
                    <div style={{ display: "flex", textAlign: "right", justifyContent: "flex-end", ...display(nameSize) }}>{teamName(m.homeTeam, m.homeLabel)}</div>
                    <Badge team={m.homeTeam} size={badge} />
                  </div>
                  <div style={{ display: "flex", ...display(Math.round(nameSize * 0.8), "rgba(255,255,255,0.35)") }}>V</div>
                  <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 16 }}>
                    <Badge team={m.awayTeam} size={badge} />
                    <div style={{ display: "flex", ...display(nameSize) }}>{teamName(m.awayTeam, m.awayLabel)}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "center", margin: "30px 0", fontSize: story ? 30 : 24, fontWeight: 700, color: "#fff", letterSpacing: 3, textTransform: "uppercase" }}>
          Free entry · Come support your team
        </div>
      </Frame>
    ),
    `wsfl-fixtures-${night}-${format}.png`,
  );
}
