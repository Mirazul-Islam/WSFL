import { getActiveSeason, getMatchDetail } from "@/lib/queries";
import { Badge, Frame, GOLD, LINE, MUTED, display, parseFormat, render } from "@/lib/share-image";
import { STAGE_LABEL } from "@/lib/league";
import { formatDay } from "@/lib/time";

export const dynamic = "force-dynamic";

type Scorer = { name: string; minutes: string[] };

/** Full-time result graphic. ?format=story|post */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const format = parseFormat(new URL(req.url).searchParams.get("format"));
  const [m, season] = await Promise.all([getMatchDetail(Number(id)), getActiveSeason()]);
  if (!m || !Number.isInteger(Number(id))) return new Response("Not found", { status: 404 });

  const live = m.status === "live" || m.status === "halftime";
  const eyebrow = m.status === "finished" ? "Full time" : m.status === "halftime" ? "Half time" : live ? "Live score" : "Matchday";
  const stage = m.stage === "group" ? (m.group?.name ? `Group ${m.group.name}` : "Group stage") : STAGE_LABEL[m.stage] ?? m.stage;
  const hasPens = m.homePens != null && m.awayPens != null;
  const homeWon = m.homeScore > m.awayScore || (m.homeScore === m.awayScore && hasPens && m.homePens! > m.awayPens!);
  const awayWon = m.awayScore > m.homeScore || (m.homeScore === m.awayScore && hasPens && m.awayPens! > m.homePens!);
  const winner = m.status === "finished" ? (homeWon ? m.homeTeam : awayWon ? m.awayTeam : null) : null;

  const scorers = (teamId: number | null) => {
    const map = new Map<string, Scorer>();
    for (const e of m.events) {
      if (e.teamId !== teamId || !["goal", "penalty_goal", "own_goal"].includes(e.type)) continue;
      const name = e.player ? `${e.player.firstName[0]}. ${e.player.lastName}` : "Goal";
      const key = `${name}${e.type === "own_goal" ? " (OG)" : ""}`;
      const s = map.get(key) ?? { name: key, minutes: [] };
      s.minutes.push(e.minute != null ? `${e.minute}'${e.type === "penalty_goal" ? " P" : ""}` : e.type === "penalty_goal" ? "P" : "");
      map.set(key, s);
    }
    return [...map.values()];
  };
  const homeScorers = scorers(m.homeTeamId);
  const awayScorers = scorers(m.awayTeamId);

  const story = format === "story";
  const badge = story ? 260 : 200;
  const title = m.stage === "final" && winner ? "Champions!" : m.status === "finished" ? "Result" : live ? "Live" : "Matchday";

  const ScorerList = ({ list, align }: { list: Scorer[]; align: "flex-start" | "flex-end" }) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align, gap: 10, flex: 1 }}>
      {list.map((s) => (
        <div key={s.name} style={{ display: "flex", gap: 10, fontSize: story ? 30 : 26, fontWeight: 700, color: "#fff" }}>
          <span>{s.name}</span>
          <span style={{ color: GOLD }}>{s.minutes.filter(Boolean).join(", ")}</span>
        </div>
      ))}
    </div>
  );

  const Side = ({ team, label, won }: { team: typeof m.homeTeam; label: string | null; won: boolean }) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: story ? 380 : 340, gap: 24, opacity: winner && !won ? 0.6 : 1 }}>
      <Badge team={team} size={badge} />
      <div style={{ display: "flex", textAlign: "center", justifyContent: "center", ...display(story ? 52 : 44) }}>{team?.name ?? label ?? "TBD"}</div>
    </div>
  );

  return render(
    format,
    (crest) => (
      <Frame format={format} crest={crest} season={season?.label || season?.name || ""} eyebrow={`${eyebrow} · ${stage}`} title={title}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", width: "100%" }}>
            <Side team={m.homeTeam} label={m.homeLabel} won={homeWon} />
            <Side team={m.awayTeam} label={m.awayLabel} won={awayWon} />
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 40,
              marginTop: story ? 50 : 30,
              padding: story ? "10px 70px 22px" : "6px 56px 16px",
              borderRadius: 40,
              background: "linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.03))",
              border: `2px solid ${LINE}`,
            }}
          >
            <div style={{ display: "flex", ...display(story ? 230 : 170, homeWon ? GOLD : "#fff"), lineHeight: 1 }}>{m.homeScore}</div>
            <div style={{ display: "flex", ...display(story ? 110 : 80, "rgba(255,255,255,0.3)"), lineHeight: 1 }}>–</div>
            <div style={{ display: "flex", ...display(story ? 230 : 170, awayWon ? GOLD : "#fff"), lineHeight: 1 }}>{m.awayScore}</div>
          </div>
          {hasPens && (
            <div style={{ display: "flex", marginTop: 22, fontSize: story ? 34 : 28, fontWeight: 700, color: GOLD, letterSpacing: 3, textTransform: "uppercase" }}>
              {m.homePens} – {m.awayPens} on penalties
            </div>
          )}
          {m.forfeitBy && (
            <div style={{ display: "flex", marginTop: 22, fontSize: story ? 30 : 24, fontWeight: 700, color: MUTED, letterSpacing: 3, textTransform: "uppercase" }}>{m.forfeitBy === "both" ? "Not played · both forfeited" : "Awarded · forfeit"}</div>
          )}
          {(homeScorers.length > 0 || awayScorers.length > 0) && (
            <div style={{ display: "flex", width: "100%", gap: 60, marginTop: story ? 60 : 34, paddingTop: story ? 40 : 26, borderTop: `2px solid ${LINE}` }}>
              <ScorerList list={homeScorers} align="flex-end" />
              <ScorerList list={awayScorers} align="flex-start" />
            </div>
          )}
          {m.kickoffAt && (
            <div style={{ display: "flex", marginTop: story ? 50 : 28, fontSize: story ? 26 : 22, fontWeight: 700, color: MUTED, letterSpacing: 3, textTransform: "uppercase" }}>
              {formatDay(m.kickoffAt)}
              {m.field ? ` · ${m.field}` : ""}
            </div>
          )}
        </div>
      </Frame>
    ),
    `wsfl-result-${m.id}-${format}.png`,
  );
}
