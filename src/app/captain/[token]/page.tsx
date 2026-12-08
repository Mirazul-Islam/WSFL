import { asc, eq, or } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { matches, players, teams } from "@/db/schema";
import { CaptainRoster, type RosterPlayer } from "@/components/captain-roster";
import { TeamBadge } from "@/components/team-badge";
import { LEAGUE, siteUrl } from "@/lib/league";
import { mailReady } from "@/lib/mail";
import { formatFull } from "@/lib/time";

export default async function CaptainPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const team = await db.query.teams.findFirst({
    where: eq(teams.captainToken, token),
    with: {
      season: true,
      players: {
        with: { waiver: { columns: { signedAt: true, isMinor: true } } },
        orderBy: [asc(players.jerseyNumber), asc(players.firstName)],
      },
    },
  });
  if (!team) notFound();
  const first = await db.query.matches.findFirst({
    where: or(eq(matches.homeTeamId, team.id), eq(matches.awayTeamId, team.id)),
    orderBy: [asc(matches.kickoffAt)],
  });

  const roster: RosterPlayer[] = team.players.map((p) => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    number: p.jerseyNumber,
    position: p.position,
    phone: p.phone,
    email: p.email,
    emailedAt: p.inviteSentAt ? formatFull(p.inviteSentAt) : null,
    captain: p.isCaptain,
    signedAt: p.waiver ? formatFull(p.waiver.signedAt) : null,
    link: `${siteUrl()}/waiver/${p.waiverToken}`,
  }));
  const signed = roster.filter((p) => p.signedAt).length;
  const { min, max } = LEAGUE.roster;
  const extra = Math.max(0, roster.length - LEAGUE.fees.playersIncluded);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <TeamBadge team={team} size={72} />
        <div className="min-w-0">
          <p className="eyebrow">{team.season.name} · Captain&apos;s page</p>
          <h1 className="display truncate text-4xl sm:text-5xl">{team.name}</h1>
          {team.captainName && (
            <p className="text-sm text-muted">Captain: {team.captainName}</p>
          )}
        </div>
      </div>

      {/* Progress */}
      <div className="card overflow-hidden">
        <div className="grid grid-cols-3 divide-x divide-line text-center">
          <Stat
            value={roster.length}
            label={`players (${min}–${max})`}
            tone={roster.length >= min ? "ok" : "warn"}
          />
          <Stat
            value={signed}
            label="waivers signed"
            tone={signed === roster.length && roster.length > 0 ? "ok" : "warn"}
          />
          <Stat
            value={roster.length - signed}
            label="still to sign"
            tone={
              roster.length > 0 && roster.length - signed === 0 ? "ok" : "warn"
            }
          />
        </div>
        <div className="flex h-2 bg-surface-3">
          <div
            className="bg-win transition-all"
            style={{ width: `${(signed / max) * 100}%` }}
          />
          <div
            className="bg-gold/70 transition-all"
            style={{ width: `${((roster.length - signed) / max) * 100}%` }}
          />
        </div>
        <p className="px-5 py-3 text-xs text-muted">
          {roster.length < min
            ? `Add at least ${min - roster.length} more player${min - roster.length > 1 ? "s" : ""} (minimum ${min}).`
            : signed < roster.length
              ? "Players who haven't signed can't play. Chase them before your first match."
              : "Everyone has signed. You're good to go."}
          {first?.kickoffAt && ` First match: ${formatFull(first.kickoffAt)}.`}
          {extra > 0 &&
            ` ${LEAGUE.fees.playersIncluded} players are included in the team fee; the other ${extra} cost $${LEAGUE.fees.extraPlayer} each.`}
        </p>
      </div>

      {/* How it works: only while getting started */}
      {roster.length < 3 && (
        <ol className="grid gap-2 sm:grid-cols-3">
          {[
            [
              "Add your players",
              "Name and shirt number. Add a mobile to send by text or WhatsApp.",
            ],
            [
              "Send each player their link",
              "Every player has their own private link. Nobody can sign for someone else.",
            ],
            [
              "They sign on their phone",
              "About 2 minutes. You'll see a ✓ here as soon as they're done.",
            ],
          ].map(([t, d], i) => (
            <li
              key={t}
              className="flex gap-3 rounded-2xl border border-line bg-surface/70 p-4"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold font-display text-ink">
                {i + 1}
              </span>
              <span>
                <span className="block text-sm font-semibold">{t}</span>
                <span className="mt-0.5 block text-xs text-muted">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      )}

      <CaptainRoster
        token={token}
        team={{
          name: team.name,
          season: team.season.label || team.season.name,
        }}
        roster={roster}
        max={max}
        hasCaptain={roster.some((p) => p.captain)}
        captainName={team.captainName}
        mailReady={mailReady()}
      />

      <p className="rounded-2xl border border-line bg-surface/60 px-5 py-4 text-xs leading-relaxed text-subtle">
        🔒 Keep this page&apos;s link to yourself: anyone who has it can change
        your roster. Once a player has signed, only the league can change their
        name or remove them. Need help? WhatsApp the league on {LEAGUE.whatsapp}
        .
      </p>
    </div>
  );
}

function Stat({
  value,
  label,
  tone,
}: {
  value: number;
  label: string;
  tone: "ok" | "warn";
}) {
  return (
    <div className="px-2 py-4">
      <p
        className={`display text-4xl tabular-nums ${tone === "ok" ? "text-green-400" : "text-fg"}`}
      >
        {value}
      </p>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
        {label}
      </p>
    </div>
  );
}
