import { eq } from "drizzle-orm";
import { db } from "@/db";
import { teams } from "@/db/schema";
import { sendAnnouncement, sendTestEmail } from "@/app/admin/email-actions";
import { ActionButton, ActionForm, Field, Submit } from "@/components/forms";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { leagueInbox, mailReady, validEmail } from "@/lib/mail";
import { getActiveSeason } from "@/lib/queries";

export const metadata = { title: "Email" };

export default async function EmailPage() {
  const season = await getActiveSeason();
  const teamList = season ? await db.query.teams.findMany({ where: eq(teams.seasonId, season.id), with: { players: { with: { waiver: { columns: { id: true } } } } } }) : [];
  const all = teamList.flatMap((t) => t.players);
  const counts = {
    captains: teamList.filter((t) => validEmail(t.contactEmail)).length,
    players: all.filter((p) => validEmail(p.email)).length,
    unsigned: all.filter((p) => !p.waiver && validEmail(p.email)).length,
  };
  const ready = mailReady();
  const noCaptainEmail = teamList.filter((t) => !validEmail(t.contactEmail));

  return (
    <div className="space-y-6">
      <AdminHeader title="Email" sub="Announcements and reminders, sent from the league Gmail." />

      <Panel title="Gmail connection" actions={ready ? <ActionButton action={sendTestEmail} className="btn-sm">Send me a test</ActionButton> : undefined}>
        {ready ? (
          <p className="text-sm text-muted">
            <span className="font-semibold text-green-400">● Connected.</span> Emails go out from the league Gmail. Contact-form messages arrive at{" "}
            <span className="text-fg">{leagueInbox()}</span>. Gmail allows about 500 recipients a day on a normal account.
          </p>
        ) : (
          <div className="space-y-2 text-sm text-muted">
            <p>
              <span className="font-semibold text-amber-300">● Not connected yet.</span> The site works without it (captains can still use WhatsApp), but nothing is emailed.
            </p>
            <p>
              In Netlify → Site configuration → Environment variables, add <code className="text-gold-2">GMAIL_USER</code> (the Gmail address) and{" "}
              <code className="text-gold-2">GMAIL_APP_PASSWORD</code> (a Google app password), then redeploy.
            </p>
          </div>
        )}
      </Panel>

      <Panel title="Send an email">
        <ActionForm action={sendAnnouncement} resetOnSuccess confirm="Send this email now?" className="space-y-4">
          <fieldset className="grid gap-2 sm:grid-cols-3">
            {(
              [
                ["captains", "All captains", `${counts.captains} with an email`, "Schedule changes, payments, meetings."],
                ["players", "All players", `${counts.players} with an email`, "League-wide news. Sent Bcc, so addresses stay private."],
                ["unsigned", "Waiver reminder", `${counts.unsigned} unsigned with an email`, "Each gets their own personal signing link."],
              ] as const
            ).map(([v, t, n, d], i) => (
              <label key={v} className="cursor-pointer rounded-2xl border border-line bg-surface-2 p-4 has-[:checked]:border-gold has-[:checked]:bg-gold/10">
                <input type="radio" name="audience" value={v} defaultChecked={i === 0} className="sr-only" />
                <span className="block font-semibold">{t}</span>
                <span className="block text-xs font-semibold text-gold">{n}</span>
                <span className="mt-1 block text-xs text-muted">{d}</span>
              </label>
            ))}
          </fieldset>
          <Field label="Subject" hint="Not needed for waiver reminders.">
            <input name="subject" className="input" maxLength={150} placeholder="Week 3 kick-off times have changed" />
          </Field>
          <Field label="Message" hint="Blank lines start a new paragraph. For waiver reminders this is an optional extra note.">
            <textarea name="message" className="input" rows={7} />
          </Field>
          <Submit disabled={!ready} pendingText="Sending…">Send email</Submit>
        </ActionForm>
        {noCaptainEmail.length > 0 && (
          <p className="mt-4 text-xs text-subtle">
            No captain email for: {noCaptainEmail.map((t) => t.name).join(", ")}. Add it on the team&apos;s page.
          </p>
        )}
      </Panel>
    </div>
  );
}
