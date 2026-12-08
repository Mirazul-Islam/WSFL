import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { teams } from "@/db/schema";
import { bulkAddPlayers, deletePlayer, deleteTeam, rotateTeamWaiverLink } from "@/app/admin/actions";
import { PlayerForm, TeamForm } from "@/components/admin-forms";
import { Avatar } from "@/components/avatar";
import { CopyButton, ShareWhatsApp } from "@/components/copy-button";
import { ActionButton, ActionForm, Submit } from "@/components/forms";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { LEAGUE, siteUrl } from "@/lib/league";
import { getGroups, getRosters } from "@/lib/queries";
import { ageOn } from "@/lib/time";

export const metadata = { title: "Team" };

export default async function AdminTeam({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const team = await db._query.teams.findFirst({ where: eq(teams.id, id) });
  if (!team) notFound();
  const [groupList, roster] = await Promise.all([getGroups(team.seasonId), getRosters([id])]);
  const teamLink = `${siteUrl()}/waiver/${team.waiverToken}`;
  const signed = roster.filter((p) => p.waiver).length;
  const due = LEAGUE.fees.team + Math.max(0, roster.length - LEAGUE.fees.playersIncluded) * LEAGUE.fees.extraPlayer;
  const shareText = `${team.name} — please sign your Wise SFL player waiver before your first match: ${teamLink}`;

  return (
    <div className="space-y-6">
      <AdminHeader
        title={<span className="flex items-center gap-4"><TeamBadge team={team} size={52} />{team.name}</span>}
        sub={`${roster.length}/${LEAGUE.roster.max} players · ${signed} waivers signed · $${team.amountPaid} of $${due} paid`}
      >
        <Link href={`/teams/${team.id}`} className="btn-ghost" target="_blank">Public page ↗</Link>
      </AdminHeader>

      <Panel
        title="Team waiver link"
        actions={
          <div className="flex flex-wrap gap-2">
            <CopyButton text={teamLink} />
            <ShareWhatsApp text={shareText} />
            <ActionButton action={rotateTeamWaiverLink.bind(null, team.id)} confirm="Reset the link? The old link will stop working." className="btn-sm">Reset link</ActionButton>
          </div>
        }
      >
        <p className="text-sm text-muted">
          Share this one link in the team group chat. Each player taps their name, fills in their details and signs. Every player also has a
          personal link below.
        </p>
        <code className="mt-3 block truncate rounded-lg bg-surface-2 px-3 py-2 text-xs text-gold-2">{teamLink}</code>
      </Panel>

      <Panel title={`Roster (${roster.length})`}>
        <div className="-mx-5 overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr><th className="w-12">#</th><th>Player</th><th>Pos</th><th>Age</th><th>Status</th><th>Waiver</th><th className="text-right">Actions</th></tr>
            </thead>
            <tbody>
              {roster.map((p) => {
                const link = `${siteUrl()}/waiver/${p.waiverToken}`;
                return (
                  <tr key={p.id}>
                    <td className="font-display text-lg text-muted">{p.jerseyNumber ?? "–"}</td>
                    <td>
                      <Link href={`/admin/players/${p.id}`} className="flex items-center gap-3 font-medium hover:text-gold">
                        <Avatar name={`${p.firstName} ${p.lastName}`} photo={p.photo} size={30} />
                        {p.firstName} {p.lastName}
                        {p.isCaptain && <span className="text-xs font-bold text-gold">C</span>}
                      </Link>
                    </td>
                    <td className="text-muted">{p.position ?? "–"}</td>
                    <td className="text-muted">{p.dateOfBirth ? ageOn(p.dateOfBirth) : "–"}</td>
                    <td>
                      {p.status === "active" ? <span className="pill bg-win/10 text-green-400">Active</span> : p.status === "suspended" ? <span className="pill bg-amber-500/15 text-amber-300" title={p.statusNote ?? ""}>Suspended</span> : <span className="pill bg-loss/15 text-red-300">Banned</span>}
                    </td>
                    <td>
                      {p.waiver ? (
                        <Link href={`/admin/waivers/${p.waiver.id}`} className="pill bg-win/10 text-green-400 hover:bg-win/20">Signed ✓</Link>
                      ) : (
                        <span className="flex items-center gap-2">
                          <span className="pill bg-amber-500/15 text-amber-300">Pending</span>
                          <CopyButton text={link} label="Link" className="text-xs font-semibold text-gold hover:text-gold-2" />
                        </span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex gap-2">
                        <Link href={`/admin/players/${p.id}`} className="btn-ghost btn-sm">Edit</Link>
                        <ActionButton action={deletePlayer.bind(null, p.id)} confirm={`Remove ${p.firstName} ${p.lastName} from the roster? Their stats and waiver will be deleted.`} variant="danger" className="btn-sm">✕</ActionButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {roster.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-muted">No players yet — add them below.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Add a player">
          <PlayerForm teamId={team.id} />
        </Panel>
        <Panel title="Quick add (paste a list)">
          <ActionForm action={bulkAddPlayers.bind(null, team.id)} resetOnSuccess className="space-y-3">
            <textarea name="lines" rows={6} className="input font-mono text-xs" placeholder={"10, Jamal Ahmed\n7 Omar Hassan\nLiam O'Brien"} />
            <p className="text-xs text-subtle">One player per line. An optional jersey number can go first.</p>
            <Submit variant="ghost">Add players</Submit>
          </ActionForm>
        </Panel>
      </div>

      <Panel title="Team details">
        <TeamForm team={team} groups={groupList} seasonId={team.seasonId} />
      </Panel>

      <Panel title="Danger zone">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Deleting a team removes its players, waivers and match events. Matches stay but show “TBD”.</p>
          <ActionButton action={deleteTeam.bind(null, team.id)} confirm={`Permanently delete ${team.name}?`} variant="danger">Delete team</ActionButton>
        </div>
      </Panel>
    </div>
  );
}
