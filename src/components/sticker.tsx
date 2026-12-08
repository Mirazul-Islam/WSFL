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
  signed: boolean;
  goals: number;
};

const POSITION: Record<string, string> = { GK: "Goalkeeper", DEF: "Defender", MID: "Midfielder", FWD: "Forward" };
export const kitStyle = (t: Pick<Team, "primaryColor" | "secondaryColor">) =>
  ({ "--kit-a": t.primaryColor, "--kit-b": t.secondaryColor }) as React.CSSProperties;

/** One slot in the team's sticker album: printed once the waiver is signed, an empty outline until then. */
export function Sticker({ p, team, code, topScorer }: { p: StickerPlayer; team: KitTeam; code: string; topScorer: boolean }) {
  const name = `${p.firstName} ${p.lastName}`;
  const ink = contrastText(team.primaryColor);
  const num = p.jerseyNumber ?? "";

  if (!p.signed) {
    return (
      <div className="sticker-slot relative flex aspect-[3/4] flex-col overflow-hidden rounded-[18px] border-2 border-dashed border-white/15 p-3">
        <div className="flex items-start justify-between">
          <span className="display text-4xl leading-none text-white/15">{num}</span>
          <span className="text-[10px] font-semibold tracking-widest text-subtle">{code}</span>
        </div>
        <Silhouette className="mx-auto mt-1 w-[62%] flex-1 text-white/[.07]" />
        <p className="truncate text-center text-sm font-semibold text-muted">{name}</p>
        <p className="mt-1 text-center text-[10px] font-semibold uppercase tracking-[.16em] text-subtle">Not printed · waiver unsigned</p>
      </div>
    );
  }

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

function Silhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 110" className={className} fill="currentColor" aria-hidden>
      <circle cx="50" cy="34" r="22" />
      <path d="M8 110c0-26 19-44 42-44s42 18 42 44Z" />
    </svg>
  );
}

/** Album progress: signed waivers out of the squad. */
export function AlbumMeter({ have, total, className }: { have: number; total: number; className?: string }) {
  const pct = total ? Math.round((have / total) * 100) : 0;
  const done = total > 0 && have === total;
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between text-[11px] font-semibold uppercase tracking-wider">
        <span className={done ? "text-gold" : "text-muted"}>{done ? "Album complete" : "Stickers"}</span>
        <span className="tabular-nums text-fg">
          {have}/{total}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className={cn("h-full rounded-full", done ? "bg-gold" : "bg-white/70")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
