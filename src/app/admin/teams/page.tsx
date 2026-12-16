import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createCaptainLogins, importCaptainEmails } from "@/app/admin/email-actions";
import { ResetPassword } from "@/components/reset-password";
import { ActionForm, Submit } from "@/components/forms";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { mailReady, validEmail } from "@/lib/mail";
import { TeamBadge } from "@/components/team-badge";
import { getActiveSeason, getGroups, getRosters, getTeams } from "@/lib/queries";

export const metadata = { title: "Teams" };

export default async function AdminTeams() {
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="Teams" sub="Create a season first." />;
  const [teamList, groupList] = await Promise.all([getTeams(season.id), getGroups(season.id)]);
  const roster = await getRosters(teamList.map((t) => t.id));
  const logins = await db.query.users.findMany({ where: eq(users.role, "team"), columns: { id: true, teamId: true, email: true, lastLoginAt: true } });
  const ready = mailReady();
  return (
    <div>
      <AdminHeader title="Teams & players" sub={`${teamList.length} teams · ${roster.length} players`}>
        <Link href="/admin/teams/new" className="btn-gold">+ New team</Link>
      </AdminHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {teamList.map((t) => {
          const ps = roster.filter((p) => p.teamId === t.id);
          const signed = ps.filter((p) => p.waiver).length;
          return (
            <Link key={t.id} href={`/admin/teams/${t.id}`} className="card flex items-center gap-4 p-4 transition hover:border-line-2">
              <TeamBadge team={t} size={48} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{t.name}</p>
                <p className="text-xs text-muted">
                  {groupList.find((g) => g.id === t.groupId) ? `Group ${groupList.find((g) => g.id === t.groupId)!.name}` : "No group"} · {ps.length} players
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full bg-gold" style={{ width: `${ps.length ? (signed / ps.length) * 100 : 0}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-subtle">{signed}/{ps.length} waivers signed</p>
              </div>
            </Link>
          );
        })}
        {teamList.length === 0 && <p className="text-muted">No teams yet.</p>}
      </div>

      <Panel title="Captain emails (paste a list)" className="mt-8">
        <ActionForm action={importCaptainEmails} className="space-y-3">
          <p className="text-sm text-muted">
            Paste captain emails with their team names, one pair per line or the email with the team on the line below, straight from WhatsApp is fine. Team
            names are matched loosely (&ldquo;Inter de hfx&rdquo; → Inter de Halifax).
          </p>
          <textarea name="lines" rows={8} className="input font-mono text-xs" placeholder={"captain@gmail.com\nBora Bora\n\nShaheen FC, other@gmail.com"} required />
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="logins" defaultChecked className="size-4 accent-[#FFC21A]" /> Create a login (email + password) for each captain
          </label>
          {ready ? (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="send" defaultChecked className="size-4 accent-[#FFC21A]" /> Email each captain their login details now
            </label>
          ) : (
            <p className="text-xs text-amber-300">Gmail isn&apos;t connected yet, so emails are only saved. Send the links later from each team&apos;s page or once Gmail is set up.</p>
          )}
          <Submit pendingText="Saving…">Save captain emails</Submit>
        </ActionForm>
      </Panel>

      <Panel title="Captain logins" className="mt-6">
        <p className="text-sm text-muted">
          Captains log in at <span className="text-fg">/login</span> and land on their team page: roster, waiver links, lineup and fixtures. Passwords are shown once
          when created; to reset one, use Staff accounts or tell the captain to use &ldquo;Forgot your password?&rdquo;.
        </p>
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
          {teamList.map((t) => {
            const l = logins.find((u) => u.teamId === t.id);
            return (
              <li key={t.id} className="px-4 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <TeamBadge team={t} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight">{t.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{l?.email ?? t.contactEmail ?? "no captain email"}</p>
                  </div>
                  {l ? (
                    <span className="pill shrink-0 bg-win/10 text-green-400">{l.lastLoginAt ? "Logged in ✓" : "Login ready"}</span>
                  ) : validEmail(t.contactEmail) ? (
                    <span className="pill shrink-0 bg-amber-500/15 text-amber-300">No login yet</span>
                  ) : (
                    <span className="pill shrink-0 bg-surface-3 text-muted">Needs email</span>
                  )}
                </div>
                {l && (
                  <div className="mt-2.5 sm:pl-10">
                    <ResetPassword id={l.id} compact />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {teamList.some((t) => validEmail(t.contactEmail) && !logins.some((u) => u.teamId === t.id)) && (
          <ActionForm action={createCaptainLogins} className="mt-4 flex flex-wrap items-center gap-4">
            <Submit pendingText="Creating…">Create missing captain logins</Submit>
            {ready && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="send" defaultChecked className="size-4 accent-[#FFC21A]" /> Email them their login
              </label>
            )}
          </ActionForm>
        )}
      </Panel>
    </div>
  );
}
