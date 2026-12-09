import { asc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { saveUser } from "@/app/admin/actions";
import { ResetPassword } from "@/components/reset-password";
import { ActionForm, Field, Submit } from "@/components/forms";
import { mailReady } from "@/lib/mail";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { getActiveSeason, getTeams } from "@/lib/queries";
import { formatFull } from "@/lib/time";

export const metadata = { title: "Staff accounts" };

const ROLE_INFO = {
  admin: "Super access: everything, including staff accounts.",
  referee: "Live scoring: start/stop matches, goals, cards, reports.",
  team: "Captain: manages their own team's roster, waivers and lineup. Create them in bulk on Teams & players.",
};

export default async function Users() {
  const list = await db.query.users.findMany({ orderBy: [asc(users.role), asc(users.name)] });
  const season = await getActiveSeason();
  const teamList = season ? await getTeams(season.id) : [];
  return (
    <div className="space-y-6">
      <AdminHeader title="Staff accounts" sub="Admins have super access. Referees can only run matches." />
      <div className="grid gap-3 sm:grid-cols-3">
        {Object.entries(ROLE_INFO).map(([r, d]) => (
          <div key={r} className="card p-4"><p className="font-semibold capitalize text-gold">{r === "team" ? "Captain" : r}</p><p className="mt-1 text-xs text-muted">{d}</p></div>
        ))}
      </div>
      <Panel title="Add an account">
        <UserForm teams={teamList} />
      </Panel>
      <div className="space-y-3">
        {list.map((u) => (
          <details key={u.id} id={`u-${u.id}`} className="card group scroll-mt-24">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-5 py-4">
              <span className="grid size-9 place-items-center rounded-full bg-surface-3 text-sm font-bold">{u.name[0]}</span>
              <span className="flex-1">
                <span className="block font-semibold">{u.name}</span>
                <span className="text-xs text-muted">{u.email}{u.lastLoginAt ? ` · last login ${formatFull(u.lastLoginAt)}` : " · never logged in"}</span>
              </span>
              <span className={`pill ${u.role === "admin" ? "bg-gold/15 text-gold" : "bg-surface-3 text-muted"}`}>{u.role === "team" ? "captain" : u.role}</span>
              {!u.active && <span className="pill bg-loss/15 text-red-300">Disabled</span>}
              <span className="text-xs text-subtle group-open:hidden">Edit ▾</span>
            </summary>
            <div className="border-t border-line p-5"><UserForm user={u} teams={teamList} /></div>
            <div className="border-t border-line p-5">
              <p className="text-sm font-semibold">Reset password</p>
              <p className="mt-1 text-xs text-muted">Makes a new password (like <span className="font-mono">chip-derby-6722</span>) and shows it to you once. Their old password stops working.</p>
              <ResetPassword id={u.id} />
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

function UserForm({ user, teams }: { user?: typeof users.$inferSelect; teams: { id: number; name: string }[] }) {
  const invite = !user && mailReady();
  return (
    <ActionForm action={saveUser} resetOnSuccess={!user} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {user && <input type="hidden" name="id" value={user.id} />}
      <Field label="Name"><input className="input" name="name" defaultValue={user?.name} required /></Field>
      <Field label="Email"><input className="input" type="email" name="email" defaultValue={user?.email} required /></Field>
      <Field label="Phone"><input className="input" name="phone" defaultValue={user?.phone ?? ""} /></Field>
      <Field label="Role">
        <select className="input" name="role" defaultValue={user?.role ?? "referee"}>
          <option value="referee">Referee</option>
          <option value="admin">Admin (super access)</option>
          <option value="team">Captain</option>
        </select>
      </Field>
      <Field label="Team (captains only)">
        <select className="input" name="teamId" defaultValue={user?.teamId ?? ""}>
          <option value="">—</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Field>
      <Field
        label={user ? "Or type a new password yourself" : invite ? "Password (optional)" : "Password"}
        hint={invite ? "Leave blank and we'll email them a link to choose their own." : "At least 8 characters."}
      >
        <input className="input" type="password" name="password" autoComplete="new-password" minLength={8} required={!user && !invite} />
      </Field>
      {user && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={user.active} className="size-4 accent-[#FFC21A]" /> Account enabled
        </label>
      )}
      <div className="sm:col-span-2 lg:col-span-3"><Submit>{user ? "Save" : "Create account"}</Submit></div>
    </ActionForm>
  );
}
