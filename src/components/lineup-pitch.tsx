import type { CSSProperties } from "react";
import type { EventType, Team } from "@/db/schema";
import { HoloCard } from "@/components/holo-card";
import { TeamBadge } from "@/components/team-badge";
import { cardLayout } from "@/lib/formations";

export type LineupCardPlayer = {
  id: number;
  firstName: string;
  lastName: string;
  jerseyNumber: number | null;
  position: string | null;
  isCaptain: boolean;
  /** Only pass a photo the player's waiver allows us to show. */
  photo: string | null;
};
type Ev = { playerId: number | null; type: EventType };

/** Largest text size (in % of card width) that keeps `text` inside `room` on one line. */
const fit = (text: string, max: number, room: number, charWidth: number) => Math.min(max, room / (Math.max(text.length, 1) * charWidth)).toFixed(2);

/** A club name short enough for the foot of a card. */
function clubLabel(team: Team | null) {
  if (!team) return "";
  if (team.name.length <= 16) return team.name;
  const tail = team.name.split(" ").slice(-2).join(" ");
  return tail.length <= 16 ? tail : team.shortName;
}

const Ball = () => (
  <svg viewBox="0 0 24 24" className="lu-ball" aria-hidden>
    <circle cx="12" cy="12" r="11" fill="#fff" stroke="#0b0b0e" strokeWidth="1.6" />
    <path d="M12 7l4.6 3.4-1.8 5.4H9.2L7.4 10.4zM12 1v6M16.6 10.4l6-2M14.8 15.8l3.5 5M9.2 15.8l-3.5 5M7.4 10.4l-6-2" fill="#0b0b0e" stroke="#0b0b0e" strokeWidth="1.4" />
  </svg>
);

/** Stand-in for players without a public photo: a silhouette in the team's shirt. */
const Silhouette = ({ team }: { team: Team | null }) => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <g fill="#0b0b0e" opacity=".75">
      <ellipse cx="50" cy="33" rx="14" ry="17" />
      <path d="M42 45h16v12H42z" />
    </g>
    <path d="M8 100c0-28 10-38 32-43 6 6 14 6 20 0 22 5 32 15 32 43z" fill={team?.primaryColor ?? "#3f3f46"} stroke={team?.secondaryColor ?? "#0b0b0e"} strokeWidth="2" />
  </svg>
);

function PlayerCard({ p, label, team, events, sub, delay = 0 }: { p: LineupCardPlayer; label: string; team: Team | null; events: Ev[]; sub?: boolean; delay?: number }) {
  const mine = events.filter((e) => e.playerId === p.id);
  const goals = mine.filter((e) => e.type === "goal" || e.type === "penalty_goal").length;
  const yellow = mine.some((e) => e.type === "yellow");
  const red = mine.some((e) => e.type === "red");
  const name = p.lastName || p.firstName;
  const club = clubLabel(team);
  const spoken = [
    `${p.firstName} ${p.lastName}`.trim(),
    label,
    p.jerseyNumber != null && `number ${p.jerseyNumber}`,
    p.isCaptain && "captain",
    goals > 0 && `${goals} goal${goals > 1 ? "s" : ""}`,
    yellow && "yellow card",
    red && "red card",
  ].filter(Boolean).join(", ");
  return (
    <HoloCard className="lu-tilt">
      <div className={sub ? "lu-card lu-silver" : "lu-card"} role="img" aria-label={spoken} title={`${p.firstName} ${p.lastName}`.trim()}>
        <div className="lu-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.photo ? <img src={p.photo} alt="" loading="lazy" /> : <Silhouette team={team} />}
        </div>
        <div className="lu-side">
          <b className={label.length > 2 ? "lu-long" : undefined}>{label}</b>
          {p.jerseyNumber != null && <span className="lu-num">{p.jerseyNumber}</span>}
          <TeamBadge team={team} size={20} className="lu-crest" />
        </div>
        <div className="lu-foot">
          <b style={{ "--fs": fit(name, 15, 84, 0.49) } as CSSProperties}>{name}</b>
          <hr />
          <p style={{ "--fs": fit(club, 8, 62, 0.74) } as CSSProperties}>
            {p.isCaptain && <span className="lu-cap">C</span>}
            {club}
          </p>
        </div>
        <span className="lu-shine" style={{ "--delay": `${delay}s` } as CSSProperties} aria-hidden />
        {(goals > 0 || yellow || red) && (
          <div className="lu-marks">
            {goals > 0 && (
              <span className="relative">
                <Ball />
                {goals > 1 && <span className="lu-count">{goals}</span>}
              </span>
            )}
            {yellow && <span className="lu-booking" style={{ background: "#ffd60a" }} />}
            {red && <span className="lu-booking" style={{ background: "#ef4444" }} />}
          </div>
        )}
      </div>
    </HoloCard>
  );
}

/** Lineup as gold player cards on a floodlit pitch, with silver cards for the substitutes. Public match page. */
export function LineupPitch({ team, formation, starters, bench, players, events }: { team: Team | null; formation: string; starters: (number | null)[]; bench: number[]; players: LineupCardPlayer[]; events: Ev[] }) {
  const byId = new Map(players.map((p) => [p.id, p]));
  const { width, slots } = cardLayout(formation);
  const subs = bench.map((id) => byId.get(id)).filter((p) => p != null);
  return (
    <div className="card min-w-0 overflow-hidden">
      <div className="h-1" style={{ background: team?.primaryColor ?? "#3f3f46" }} />
      <div className="flex items-center gap-3 px-4 py-3">
        <TeamBadge team={team} size={34} />
        <p className="min-w-0 flex-1 truncate font-semibold">{team?.name ?? "TBD"}</p>
        <p className="font-display text-xl text-gold">{formation}</p>
      </div>
      <div className="lu-stadium">
        <div className="lu-crowd" />
        <div className="lu-grass" />
        <div className="lu-lights" />
        {slots.map((s, i) => {
          const p = starters[i] != null ? byId.get(starters[i]!) : null;
          return p ? (
            <div key={i} className="lu-slot" style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${width}cqw` }}>
              <PlayerCard p={p} label={s.label} team={team} events={events} delay={i * 0.35} />
            </div>
          ) : null;
        })}
      </div>
      {subs.length > 0 && (
        <div className="border-t border-line px-4 pb-4 pt-3">
          <p className="mb-2.5 text-xs font-semibold text-muted">Substitutes</p>
          <div className="lu-bench">
            {subs.map((p, i) => (
              <PlayerCard key={p.id} p={p} label={p.position || "SUB"} team={team} events={events} sub delay={3 + i * 0.35} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
