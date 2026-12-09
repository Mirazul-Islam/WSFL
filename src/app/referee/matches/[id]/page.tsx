import Link from "next/link";
import { notFound } from "next/navigation";
import { claimMatch } from "../../actions";
import { ActionButton } from "@/components/forms";
import { RefereeConsole, type ConsoleMatch, type ConsoleTeam } from "@/components/referee-console";
import { requireReferee } from "@/lib/auth";
import { STAGE_LABEL } from "@/lib/league";
import { getMatchDetail, getRosters } from "@/lib/queries";
import { formatDateTime , kickoffTime, kickoffDateTime } from "@/lib/time";

export const metadata = { title: "Live console" };

export default async function ConsolePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireReferee();
  const m = await getMatchDetail(Number((await params).id));
  if (!m) notFound();
  const allowed = me.role === "admin" || m.refereeId === me.id;
  const roster = await getRosters([m.homeTeamId, m.awayTeamId].filter(Boolean) as number[]);

  const team = (t: typeof m.homeTeam): ConsoleTeam =>
    t && {
      id: t.id,
      name: t.name,
      shortName: t.shortName,
      color: t.primaryColor,
      players: roster
        .filter((p) => p.teamId === t.id && p.status !== "banned")
        .map((p) => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, number: p.jerseyNumber, position: p.position, waiver: !!p.waiver, status: p.status, captain: p.isCaptain })),
    };

  const data: ConsoleMatch = {
    id: m.id,
    status: m.status,
    stage: m.stage,
    halfLength: m.halfLength,
    firstHalfStartedAt: m.firstHalfStartedAt?.toISOString() ?? null,
    pausedAt: m.pausedAt?.toISOString() ?? null,
    secondHalfStartedAt: m.secondHalfStartedAt?.toISOString() ?? null,
    homeScore: m.homeScore,
    awayScore: m.awayScore,
    homePens: m.homePens,
    awayPens: m.awayPens,
    report: m.refereeReport,
    home: team(m.homeTeam),
    away: team(m.awayTeam),
    events: m.events.map((e) => ({
      id: e.id, type: e.type, teamId: e.teamId, playerId: e.playerId, minute: e.minute, note: e.note,
      playerName: e.player ? `${e.player.firstName} ${e.player.lastName}` : null,
      playerTeamId: e.player?.teamId ?? null,
    })),
  };

  const unsigned = roster.filter((p) => !p.waiver && p.status !== "banned");
  const suspended = roster.filter((p) => p.status === "suspended");

  return (
    <div>
      <div className="mx-auto mb-4 flex max-w-3xl flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span className="flex items-center gap-3">
          <Link href="/referee" className="hover:text-fg">← My matches</Link>
          <Link href={`/referee/laws?match=${m.id}`} className="rounded-lg border border-line-2 px-2 py-0.5 text-xs font-semibold text-fg hover:border-gold/50">
            § Laws
          </Link>
        </span>
        <span>{m.stage === "group" && m.group ? `Group ${m.group.name}` : STAGE_LABEL[m.stage]} · {kickoffDateTime(m)}{m.field ? ` · ${m.field}` : ""}</span>
      </div>
      {!allowed ? (
        <div className="card mx-auto max-w-3xl p-8 text-center">
          <p className="text-muted">{m.refereeId ? "Another referee is assigned to this match." : "This match has no referee yet."}</p>
          {!m.refereeId && <div className="mt-4"><ActionButton action={claimMatch.bind(null, m.id)} variant="gold">Claim this match</ActionButton></div>}
        </div>
      ) : (
        <>
          {(unsigned.length > 0 || suspended.length > 0) && m.status === "scheduled" && (
            <div className="mx-auto mb-4 max-w-3xl space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
              <p className="font-semibold">Pre-match eligibility check</p>
              {unsigned.length > 0 && <p>Waiver not signed: {unsigned.map((p) => `${p.firstName} ${p.lastName}`).join(", ")}</p>}
              {suspended.length > 0 && <p>Suspended: {suspended.map((p) => `${p.firstName} ${p.lastName}`).join(", ")}</p>}
            </div>
          )}
          <RefereeConsole m={data} isAdmin={me.role === "admin"} />
        </>
      )}
    </div>
  );
}
