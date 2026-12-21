import Link from "next/link";
import type { StandingRow } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { TeamBadge } from "./team-badge";

const formColor = { W: "bg-win", D: "bg-draw", L: "bg-loss" } as const;

export function FormGuide({ form }: { form: StandingRow["form"] }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: 5 }).map((_, i) => {
        const r = form[i];
        return (
          <span
            key={i}
            title={r}
            className={cn("grid size-5 place-items-center rounded-full text-[9px] font-bold text-ink", r ? formColor[r] : "bg-surface-3")}
          >
            {r ?? ""}
          </span>
        );
      })}
    </div>
  );
}

export function StandingsTable({
  rows,
  qualifiers = 2,
  compact = false,
}: {
  rows: StandingRow[];
  qualifiers?: number;
  compact?: boolean;
}) {
  return (
    <div className="overflow-x-auto no-scrollbar">
      <table className="table-base">
        <thead>
          <tr>
            <th className="w-8 text-center">#</th>
            <th>Team</th>
            <th className="text-center">P</th>
            {!compact && (
              <>
                <th className="hidden text-center sm:table-cell">W</th>
                <th className="hidden text-center sm:table-cell">D</th>
                <th className="hidden text-center sm:table-cell">L</th>
                <th className="hidden text-center sm:table-cell">GF</th>
                <th className="hidden text-center sm:table-cell">GA</th>
              </>
            )}
            <th className="text-center">GD</th>
            <th className="text-center">Pts</th>
            {!compact && <th className="hidden md:table-cell">Form</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.team.id} className="group">
              <td className="relative text-center font-display text-base text-muted">
                {i < qualifiers && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-gold" />}
                {i + 1}
              </td>
              <td>
                <Link href={`/teams/${r.team.id}`} className="flex items-center gap-2.5 font-semibold hover:text-gold">
                  <TeamBadge team={r.team} size={24} />
                  <span className="truncate">{compact ? r.team.name : r.team.name}</span>
                  {r.bonus > 0 && (
                    <span className="pill bg-win/15 px-1.5 text-[10px] text-green-300" title={`${r.bonus} extra point(s) awarded`}>
                      +{r.bonus}
                    </span>
                  )}
                  {r.deducted > 0 && (
                    <span className="pill bg-loss/15 px-1.5 text-[10px] text-red-300" title={`${r.deducted} point(s) deducted`}>
                      −{r.deducted}
                    </span>
                  )}
                </Link>
              </td>
              <td className="text-center tabular-nums text-muted">{r.played}</td>
              {!compact && (
                <>
                  <td className="hidden text-center tabular-nums text-muted sm:table-cell">{r.won}</td>
                  <td className="hidden text-center tabular-nums text-muted sm:table-cell">{r.drawn}</td>
                  <td className="hidden text-center tabular-nums text-muted sm:table-cell">{r.lost}</td>
                  <td className="hidden text-center tabular-nums text-muted sm:table-cell">{r.gf}</td>
                  <td className="hidden text-center tabular-nums text-muted sm:table-cell">{r.ga}</td>
                </>
              )}
              <td className="text-center tabular-nums text-muted">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
              <td className="text-center font-display text-lg tabular-nums">{r.points}</td>
              {!compact && (
                <td className="hidden md:table-cell">
                  <FormGuide form={r.form} />
                </td>
              )}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={11} className="py-8 text-center text-muted">
                No teams yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
