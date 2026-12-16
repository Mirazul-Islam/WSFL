import type { Team } from "@/db/schema";
import { cn, contrastText } from "@/lib/utils";
import { BallIcon } from "./icons";
import { HoloCard } from "./holo-card";
import { TeamBadge } from "./team-badge";

type KitTeam = Pick<Team, "name" | "shortName" | "primaryColor" | "secondaryColor" | "logo">;

export type StickerPlayer = {
  id: number;
  firstName: string;
  lastName: string;
  jerseyNumber: number | null;
  position: string | null;
  isCaptain: boolean;
  status: string;
  /** Only passed when the player has signed and allowed media use. */
  photo: string | null;
  goals: number;
};

const POSITION: Record<string, string> = { GK: "Goalkeeper", DEF: "Defender", MID: "Midfielder", FWD: "Forward" };
export const kitStyle = (t: Pick<Team, "primaryColor" | "secondaryColor">) =>
  ({ "--kit-a": t.primaryColor, "--kit-b": t.secondaryColor }) as React.CSSProperties;

/** One sticker in the team's album. Waiver status is never shown publicly; the photo only appears with media consent. */
export function Sticker({ p, team, code, topScorer }: { p: StickerPlayer; team: KitTeam; code: string; topScorer: boolean }) {
  const name = `${p.firstName} ${p.lastName}`;
  const ink = contrastText(team.primaryColor);
  const num = p.jerseyNumber ?? "";

  return (
    <div className="sticker-print">
      <HoloCard className={cn("rounded-[18px] p-[3px]", p.isCaptain ? "gold-frame" : "")}>
        <div
          className="relative flex aspect-[3/4] flex-col overflow-hidden rounded-[15px]"
          style={p.isCaptain ? undefined : { boxShadow: `0 0 0 3px ${team.secondaryColor}` }}
        >
          {/* Kit background */}
          <div className="kit absolute inset-0" style={kitStyle(team)} />
          {p.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photo} alt="" className="absolute inset-x-0 top-0 h-[78%] w-full object-cover object-top" />
          ) : (
            <span className="display absolute inset-x-0 top-[16%] text-center text-[5.5rem] leading-none opacity-25 sm:text-[6.5rem]" style={{ color: ink }}>
              {(p.firstName[0] ?? "") + (p.lastName[0] ?? "")}
            </span>
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/90" />

          {/* Top: number and crest */}
          <div className="relative flex items-start justify-between p-2.5">
            <span className="display text-4xl leading-none text-white drop-shadow-[0_2px_6px_rgba(0,0,0,.6)] sm:text-5xl">
              {num}
            </span>
            <TeamBadge team={team} size={28} />
          </div>

          <div className="relative mt-auto px-2.5 pb-2.5">
            <div className="flex flex-wrap gap-1">
              {p.isCaptain && <span className="rounded bg-gold px-1.5 text-[10px] font-bold text-ink">CAPTAIN</span>}
              {topScorer && p.goals > 0 && <span className="rounded bg-white px-1.5 text-[10px] font-bold text-ink">TOP SCORER</span>}
              {p.status === "suspended" && <span className="rounded bg-loss px-1.5 text-[10px] font-bold text-white">SUSPENDED</span>}
            </div>
            <p className="display mt-1 truncate text-xl leading-tight text-white sm:text-2xl">{p.lastName}</p>
            <p className="truncate text-xs text-white/70">{p.firstName}</p>
            <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/60">
              <span>{POSITION[p.position ?? ""] ?? "Player"}</span>
              {p.goals > 0 ? (
                <span className="flex items-center gap-1 text-gold">
                  <BallIcon size={11} /> {p.goals}
                </span>
              ) : (
                <span>{code}</span>
              )}
            </div>
          </div>
        </div>
      </HoloCard>
    </div>
  );
}

/** Squad size, shown on the public album (no waiver status). */
export function SquadCount({ total, className }: { total: number; className?: string }) {
  return (
    <p className={cn("text-[11px] font-semibold uppercase tracking-wider text-white/70", className)}>
      {total ? `${total} player${total === 1 ? "" : "s"}` : "Squad to be announced"}
    </p>
  );
}
