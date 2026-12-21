import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { lineups, players, teams } from "@/db/schema";
import { CaptainRoster, type RosterPlayer } from "@/components/captain-roster";
import { CopyButton } from "@/components/copy-button";
import { Countdown } from "@/components/countdown";
import { LineupBuilder, type LineupMatch, type LineupPlayer, type SavedLineup } from "@/components/lineup-builder";
import { ActionForm, Submit } from "@/components/forms";
import { ImageInput } from "@/components/image-input";
import { captainSaveLogo } from "@/app/captain/actions";
import { TeamBadge } from "@/components/team-badge";
import { LEAGUE, STAGE_LABEL, siteUrl } from "@/lib/league";
import { getCurrentUser } from "@/lib/auth";
import { mailReady } from "@/lib/mail";
import { getMatches, getStandings, isLive, type MatchWithTeams } from "@/lib/queries";
import { formatShortDay, kickoffDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

type Tab = "overview" | "squad" | "players";

export default async function CaptainPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ tab?: string; match?: string }> }) {
  const { token } = await params;
  const sp = await searchParams;
  const team = await db.query.teams.findFirst({
    where: eq(teams.captainToken, token),
    with: {
      season: true,
      players: { with: { waiver: { columns: { signedAt: true, isMinor: true } } }, orderBy: [asc(players.jerseyNumber), asc(players.firstName)] },
    },
  });
  if (!team) notFound();

  const [allMatches, tables, lineupRows] = await Promise.all([
    getMatches(team.seasonId),
    getStandings(team.seasonId),
    db.query.lineups.findMany({ where: eq(lineups.teamId, team.id) }),
  ]);
  const mine = allMatches.filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id);
  const upcoming = mine.filter((m) => m.status !== "finished" && m.status !== "cancelled");
  const results = mine.filter((m) => m.status === "finished").reverse();
  const next = upcoming[0] ?? null;
  const lineupFor = new Map(lineupRows.map((l) => [l.matchId, l]));
  const table = tables.find((t) => t.rows.some((r) => r.team.id === team.id));
  const pos = table ? table.rows.findIndex((r) => r.team.id === team.id) : -1;
  const me = table?.rows[pos];

  const roster: RosterPlayer[] = team.players.map((p) => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    number: p.jerseyNumber,
    position: p.position,
    phone: p.phone,
    email: p.email,
    photo: p.photo,
    emailedAt: p.inviteSentAt ? formatShortDay(p.inviteSentAt) : null,
    captain: p.isCaptain,
    signedAt: p.waiver ? formatShortDay(p.waiver.signedAt) : null,
    link: `${siteUrl()}/waiver/${p.waiverToken}`,
  }));
  const signed = roster.filter((p) => p.signedAt).length;
  const { min, max } = LEAGUE.roster;
  const tab: Tab = sp.tab === "squad" || sp.tab === "players" ? sp.tab : "overview";
  const base = `/captain/${token}`;
  const opp = (m: MatchWithTeams) => (m.homeTeamId === team.id ? (m.awayTeam?.name ?? m.awayLabel ?? "TBD") : (m.homeTeam?.name ?? m.homeLabel ?? "TBD"));
  const oppTeam = (m: MatchWithTeams) => (m.homeTeamId === team.id ? m.awayTeam : m.homeTeam);
  const matchUrl = (m: MatchWithTeams) => `${siteUrl()}/matches/${m.id}`;
  const viewer = await getCurrentUser();
  const alsoReferee = !!viewer?.canReferee && viewer.teamId === team.id;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <TeamBadge team={team} size={72} />
        <div className="min-w-0">
          <p className="eyebrow">Captain · {team.season.label || team.season.name}</p>
          <h1 className="display truncate text-4xl sm:text-5xl">{team.name}</h1>
          <p className="text-sm text-muted">
            {table && me ? `${ordinal(pos + 1)} in ${table.group.name === "League" ? "the league" : `Group ${table.group.name}`} · ${me.points} pts` : team.captainName ? `Captain: ${team.captainName}` : ""}
          </p>
        </div>
        {alsoReferee && (
          <Link href="/referee" className="btn-ghost btn-sm ml-auto shrink-0">
            Referee console →
          </Link>
        )}
      </div>

      {/* Tabs */}
      <nav className="sticky top-0 z-20 -mx-4 flex gap-1 border-b border-line bg-ink/85 px-4 py-2 backdrop-blur">
        {(
          [
            ["overview", "Overview"],
            ["squad", "Lineup"],
            ["players", `Players ${roster.length}`],
          ] as const
        ).map(([k, l]) => (
          <Link key={k} href={`${base}?tab=${k}`} scroll={false} className={cn("rounded-xl px-4 py-2 text-sm font-semibold transition", tab === k ? "bg-gold text-ink" : "text-muted hover:bg-surface-2 hover:text-fg")}>
            {l}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="space-y-6">
          {roster.length === 0 && (
            <Link href="?tab=players" className="flex items-center gap-4 rounded-2xl border border-gold/40 bg-gold/10 p-5 transition hover:bg-gold/15">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold font-display text-xl text-ink">1</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-gold">Start here: add your players</span>
                <span className="mt-0.5 block text-sm text-muted">Add yourself first, then your teammates. Each one gets a personal waiver link to sign.</span>
              </span>
              <span className="btn-gold btn-sm hidden shrink-0 sm:inline-flex">Add players →</span>
            </Link>
          )}
          {/* Next match */}
          {next ? (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-3 text-xs font-bold uppercase tracking-[.16em]">
                <span className={isLive(next) ? "flex items-center gap-2 text-live" : "text-gold"}>
                  {isLive(next) && <span className="live-dot" />}
                  {isLive(next) ? "Live now" : "Next match"}
                </span>
                <span className="text-muted">{STAGE_LABEL[next.stage] ?? next.stage}</span>
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 py-6 text-center">
                <div className="flex flex-col items-center gap-2">
                  <TeamBadge team={team} size={56} />
                  <span className="text-sm font-semibold">{team.name}</span>
                </div>
                <span className="display text-3xl text-subtle">{isLive(next) ? `${next.homeTeamId === team.id ? next.homeScore : next.awayScore}–${next.homeTeamId === team.id ? next.awayScore : next.homeScore}` : "vs"}</span>
                <div className="flex flex-col items-center gap-2">
                  <TeamBadge team={oppTeam(next)} size={56} />
                  <span className="text-sm font-semibold">{opp(next)}</span>
                </div>
              </div>
              <p className="pb-4 text-center text-sm text-muted">
                {kickoffDateTime(next)}
                {next.field && ` · ${next.field}`} · {team.season.venue}
              </p>
              {next.kickoffAt && !next.timeTbc && next.kickoffAt.getTime() > Date.now() && (
                <div className="pb-5">
                  <Countdown to={next.kickoffAt.toISOString()} />
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-2 border-t border-line bg-surface-2/40 px-5 py-3">
                <Link href={`${base}?tab=squad&match=${next.id}`} className="btn-gold btn-sm">
                  {lineupFor.has(next.id) ? "Edit lineup ✓" : "Set lineup"}
                </Link>
                <Link href={`/matches/${next.id}`} className="btn-ghost btn-sm">
                  Match page
                </Link>
                <a
                  className="btn-ghost btn-sm"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://wa.me/?text=${encodeURIComponent(`Next up: ${team.name} vs ${opp(next)}, ${kickoffDateTime(next)}${next.field ? `, ${next.field}` : ""} at the ${team.season.venue}. Be there 30 min early! ${matchUrl(next)}`)}`}
                >
                  Share with team
                </a>
              </div>
            </section>
          ) : (
            <p className="card px-5 py-8 text-center text-muted">No upcoming matches scheduled.</p>
          )}

          {/* Matchday checklist */}
          <section className="card p-5">
            <h2 className="display text-2xl">Ready for matchday?</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <Check ok={roster.length >= min} text={roster.length >= min ? `${roster.length} players registered` : `${roster.length} players: add at least ${min - roster.length} more`} href={`${base}?tab=players`} />
              <Check ok={roster.length > 0 && signed === roster.length} text={signed === roster.length && roster.length ? "Every waiver signed" : `${roster.length - signed} waiver${roster.length - signed === 1 ? "" : "s"} still to sign`} href={`${base}?tab=players`} />
              {next && <Check ok={lineupFor.has(next.id)} text={lineupFor.has(next.id) ? `Lineup set for ${opp(next)}` : `No lineup yet for ${opp(next)}`} href={`${base}?tab=squad&match=${next.id}`} />}
            </ul>
          </section>

          {/* Group table */}
          {table && (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <h2 className="text-sm font-semibold">{table.group.name === "League" ? "Table" : `Group ${table.group.name}`}</h2>
                <Link href="/standings" className="text-xs text-gold">
                  Full table →
                </Link>
              </div>
              <table className="w-full text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-subtle">
                  <tr>
                    <th className="w-8 py-2 pl-5 text-left">#</th>
                    <th className="text-left">Team</th>
                    <th>P</th>
                    <th>GD</th>
                    <th className="pr-5">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((r, i) => (
                    <tr key={r.team.id} className={cn("border-t border-line", r.team.id === team.id && "bg-gold/10 font-semibold")}>
                      <td className="py-2 pl-5 text-muted">{i + 1}</td>
                      <td className="truncate">{r.team.name}</td>
                      <td className="text-center">{r.played}</td>
                      <td className="text-center">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                      <td className="pr-5 text-center font-display text-lg">{r.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-line px-5 py-2 text-xs text-subtle">Top {team.season.qualifiersPerGroup} qualify for the semi-finals.</p>
            </section>
          )}

          {/* Fixtures & results */}
          <section className="card overflow-hidden">
            <h2 className="border-b border-line px-5 py-3 text-sm font-semibold">Fixtures</h2>
            <ul className="divide-y divide-line">
              {upcoming.map((m) => (
                <li key={m.id}>
                  <Link href={`/matches/${m.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
                    <TeamBadge team={oppTeam(m)} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">vs {opp(m)}</span>
                      <span className="text-xs text-muted">
                        {kickoffDateTime(m)}
                        {m.field && ` · ${m.field}`} · {STAGE_LABEL[m.stage] ?? m.stage}
                      </span>
                    </span>
                    <span className={cn("pill", lineupFor.has(m.id) ? "bg-win/10 text-green-400" : "bg-surface-3 text-muted")}>{lineupFor.has(m.id) ? "Lineup ✓" : "No lineup"}</span>
                  </Link>
                </li>
              ))}
              {upcoming.length === 0 && <li className="px-5 py-6 text-center text-sm text-muted">No fixtures left.</li>}
            </ul>
            {results.length > 0 && (
              <>
                <h2 className="border-y border-line px-5 py-3 text-sm font-semibold">Results</h2>
                <ul className="divide-y divide-line">
                  {results.map((m) => {
                    const us = m.homeTeamId === team.id ? m.homeScore : m.awayScore;
                    const them = m.homeTeamId === team.id ? m.awayScore : m.homeScore;
                    const usP = m.homeTeamId === team.id ? m.homePens : m.awayPens;
                    const themP = m.homeTeamId === team.id ? m.awayPens : m.homePens;
                    const r = us > them || (us === them && usP != null && themP != null && usP > themP) ? "W" : us < them || (us === them && usP != null && themP != null && usP < themP) ? "L" : "D";
                    return (
                      <li key={m.id}>
                        <Link href={`/matches/${m.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
                          <span className={cn("grid size-7 place-items-center rounded-md font-display text-sm", r === "W" ? "bg-win text-ink" : r === "L" ? "bg-loss text-white" : "bg-surface-3 text-fg")}>{r}</span>
                          <span className="min-w-0 flex-1 truncate text-sm">vs {opp(m)}</span>
                          <span className="font-display text-xl tabular-nums">
                            {us}–{them}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>

          <section className="card p-5">
            <h2 className="font-semibold">Team logo</h2>
            <p className="mt-1 text-xs text-muted">Shows on the website, fixtures, match pages and share images. Upload any logo or picture: we tidy it up and show you how it looks before you save.</p>
            <ActionForm action={captainSaveLogo.bind(null, token)} className="mt-4 flex flex-wrap items-end gap-4">
              <ImageInput name="logo" label="Logo" initial={team.logo} edit="logo" color={team.primaryColor} teamName={team.name} />
              <Submit variant="ghost" pendingText="Saving…">Save logo</Submit>
            </ActionForm>
          </section>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Your public team page:</span>
            <CopyButton text={`${siteUrl()}/teams/${team.id}`} label="Copy link" />
            <Link href={`/teams/${team.id}`} className="btn-ghost btn-sm">
              Open ↗
            </Link>
          </div>
        </div>
      )}

      {tab === "squad" &&
        (upcoming.length === 0 ? (
          <p className="card px-5 py-8 text-center text-muted">No upcoming matches to pick a lineup for.</p>
        ) : roster.length === 0 ? (
          <p className="card px-5 py-8 text-center text-muted">
            Add your players first. <Link href={`${base}?tab=players`} className="text-gold">Players →</Link>
          </p>
        ) : (
          <LineupBuilder
            token={token}
            teamName={team.name}
            color={team.primaryColor}
            initialMatchId={upcoming.some((m) => m.id === Number(sp.match)) ? Number(sp.match) : upcoming[0].id}
            matches={upcoming.map(
              (m): LineupMatch => ({ id: m.id, label: `${kickoffDateTime(m)} · vs ${opp(m)}`, opponent: opp(m), when: `${kickoffDateTime(m)}${m.field ? `, ${m.field}` : ""}`, url: matchUrl(m) }),
            )}
            saved={Object.fromEntries(lineupRows.map((l) => [l.matchId, { formation: l.formation, starters: l.starters, bench: l.bench } satisfies SavedLineup]))}
            roster={team.players.map(
              (p): LineupPlayer => ({
                id: p.id,
                first: p.firstName,
                last: p.lastName,
                number: p.jerseyNumber,
                position: p.position,
                eligible: p.status !== "active" ? "suspended" : p.waiver ? "ok" : "unsigned",
              }),
            )}
          />
        ))}

      {tab === "players" && (
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="grid grid-cols-3 divide-x divide-line text-center">
              <Stat value={roster.length} label={`players (${min}–${max})`} tone={roster.length >= min ? "ok" : "warn"} />
              <Stat value={signed} label="waivers signed" tone={signed === roster.length && roster.length > 0 ? "ok" : "warn"} />
              <Stat value={roster.length - signed} label="still to sign" tone={roster.length > 0 && roster.length - signed === 0 ? "ok" : "warn"} />
            </div>
            <div className="flex h-2 bg-surface-3">
              <div className="bg-win transition-all" style={{ width: `${(signed / max) * 100}%` }} />
              <div className="bg-gold/70 transition-all" style={{ width: `${((roster.length - signed) / max) * 100}%` }} />
            </div>
            <p className="px-5 py-3 text-xs text-muted">
              {roster.length < min
                ? `Add at least ${min - roster.length} more player${min - roster.length > 1 ? "s" : ""} (minimum ${min}).`
                : signed < roster.length
                  ? "Players who haven't signed can't play. Chase them before your next match."
                  : "Everyone has signed. You're good to go."}
              {roster.length > LEAGUE.fees.playersIncluded &&
                ` ${LEAGUE.fees.playersIncluded} players are included in the team fee; the other ${roster.length - LEAGUE.fees.playersIncluded} cost $${LEAGUE.fees.extraPlayer} each.`}
            </p>
          </div>

          {roster.length < 3 && (
            <ol className="grid gap-2 sm:grid-cols-3">
              {[
                ["Add your players", "Name and email. Shirt number, mobile and photo are optional."],
                ["Send each player their link", "Every player has their own private link. Nobody can sign for someone else."],
                ["They sign on their phone", "About 2 minutes. You'll see a ✓ here as soon as they're done."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3 rounded-2xl border border-line bg-surface/70 p-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold font-display text-ink">{i + 1}</span>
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
            team={{ name: team.name, season: team.season.label || team.season.name }}
            roster={roster}
            max={max}
            hasCaptain={roster.some((p) => p.captain)}
            captainName={team.captainName}
            captainEmail={team.contactEmail}
            mailReady={mailReady()}
          />
        </div>
      )}

      <p className="rounded-2xl border border-line bg-surface/60 px-5 py-4 text-xs leading-relaxed text-subtle">
        🔒 Keep this page to yourself: anyone with its link or your login can change your roster. You can fix a player&apos;s name at any time; once they have signed, only the league
        can remove them. Need help? Message the league through the contact form on wsfl.ca.
      </p>
    </div>
  );
}

function Check({ ok, text, href }: { ok: boolean; text: string; href: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-surface-2">
        <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold", ok ? "bg-win/20 text-green-400" : "bg-amber-400/15 text-amber-300")}>{ok ? "✓" : "!"}</span>
        <span className={ok ? "text-muted" : "font-semibold"}>{text}</span>
        {!ok && <span className="ml-auto text-xs text-gold">Fix →</span>}
      </Link>
    </li>
  );
}

function Stat({ value, label, tone }: { value: number; label: string; tone: "ok" | "warn" }) {
  return (
    <div className="px-2 py-4">
      <p className={`display text-4xl tabular-nums ${tone === "ok" ? "text-green-400" : "text-fg"}`}>{value}</p>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
    </div>
  );
}

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
