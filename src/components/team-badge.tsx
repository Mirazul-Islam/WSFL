import type { Team } from "@/db/schema";
import { cn, contrastText, initials } from "@/lib/utils";

type T = Pick<Team, "name" | "shortName" | "primaryColor" | "secondaryColor" | "logo">;

/** Team crest: uploaded logo if present, otherwise a generated shield in the team's colours. */
export function TeamBadge({ team, size = 32, className }: { team: T | null | undefined; size?: number; className?: string }) {
  if (!team) {
    return (
      <span
        className={cn("inline-grid shrink-0 place-items-center rounded-lg border border-dashed border-line-2 text-[10px] text-subtle", className)}
        style={{ width: size, height: size }}
      >
        ?
      </span>
    );
  }
  if (team.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={team.logo} alt="" width={size} height={size} className={cn("shrink-0 object-contain", className)} style={{ width: size, height: size }} />;
  }
  const label = (team.shortName || initials(team.name)).slice(0, 3);
  return (
    <svg viewBox="0 0 40 44" width={size} height={size * 1.1} className={cn("shrink-0", className)} aria-hidden>
      <path d="M6 2h28l4 4v20L20 42 2 26V6z" fill={team.primaryColor} />
      <path d="M6 2h28l4 4v20L20 42 2 26V6z" fill="none" stroke={team.secondaryColor} strokeOpacity=".7" strokeWidth="2.2" />
      <path d="M2 20 38 8v6L2 26z" fill={team.secondaryColor} opacity=".22" />
      <text
        x="20"
        y="25"
        textAnchor="middle"
        fontFamily="Anton, Impact, sans-serif"
        fontSize={label.length > 2 ? 12 : 14}
        letterSpacing=".5"
        fill={contrastText(team.primaryColor)}
      >
        {label}
      </text>
    </svg>
  );
}
