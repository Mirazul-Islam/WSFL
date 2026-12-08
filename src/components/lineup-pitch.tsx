import type { Team } from "@/db/schema";
import { slotsFor } from "@/lib/formations";
import { contrastText } from "@/lib/utils";

type P = { id: number; firstName: string; lastName: string; jerseyNumber: number | null };

/** Read-only lineup on a small vertical pitch, for the public match page. */
export function LineupPitch({ team, formation, starters, bench, players }: { team: Team | null; formation: string; starters: (number | null)[]; bench: number[]; players: P[] }) {
  const byId = new Map(players.map((p) => [p.id, p]));
  const color = team?.primaryColor ?? "#3f3f46";
  const slots = slotsFor(formation);
  return (
    <div className="card overflow-hidden">
      <div className="h-1" style={{ background: color }} />
      <div className="flex items-baseline justify-between px-4 pt-3">
        <p className="truncate text-sm font-semibold">{team?.name ?? "TBD"}</p>
        <p className="font-display text-lg text-gold">{formation}</p>
      </div>
      <div className="relative m-3 aspect-[3/4] overflow-hidden rounded-2xl bg-[repeating-linear-gradient(180deg,#0f3d25_0,#0f3d25_10%,#11472b_10%,#11472b_20%)]">
        <div className="absolute inset-2 rounded-xl border border-white/20" />
        <div className="absolute inset-x-2 top-1/2 border-t border-white/20" />
        <div className="absolute bottom-2 left-1/2 h-[13%] w-[44%] -translate-x-1/2 border border-b-0 border-white/20" />
        {slots.map((s, i) => {
          const p = starters[i] != null ? byId.get(starters[i]!) : null;
          if (!p) return null;
          return (
            <div key={i} className="absolute flex w-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
              <span className="grid size-8 place-items-center rounded-full border-2 border-white/80 font-display text-base shadow" style={{ background: color, color: contrastText(color) }}>
                {p.jerseyNumber ?? "•"}
              </span>
              <span className="max-w-full truncate rounded bg-black/60 px-1 text-[9px] font-bold text-white">{p.lastName || p.firstName}</span>
            </div>
          );
        })}
      </div>
      {bench.length > 0 && (
        <p className="px-4 pb-3 text-xs text-muted">
          <span className="font-semibold text-fg">Subs: </span>
          {bench
            .map((id) => byId.get(id))
            .filter(Boolean)
            .map((p) => `${p!.jerseyNumber != null ? `${p!.jerseyNumber} ` : ""}${p!.firstName} ${p!.lastName}`)
            .join(" · ")}
        </p>
      )}
    </div>
  );
}
