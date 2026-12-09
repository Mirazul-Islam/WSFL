import type { Metadata } from "next";
import { ActionForm, Field, Submit } from "@/components/forms";
import { FacebookIcon, InstagramIcon, MailIcon, TiktokIcon, WhatsappIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { LEAGUE } from "@/lib/league";
import { sendContact } from "./actions";
import { CONTACT_TOPICS } from "./topics";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with Wise SFL: team registration, sponsorship, waivers and more." };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const preset = CONTACT_TOPICS.find((t) => t.toLowerCase().startsWith((topic ?? "").toLowerCase().replace(/-/g, " "))) ?? CONTACT_TOPICS[0];

  return (
    <>
      <PageHeader eyebrow="Contact" title="Talk to the league">
        Registering a team, looking for a team, sponsorship or a question about a match. Send us a message and we&apos;ll reply by email.
      </PageHeader>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-6 sm:p-8">
          <ActionForm action={sendContact} resetOnSuccess className="space-y-4">
            <input type="hidden" name="t" value={Date.now()} />
            {/* Honeypot: hidden from people, filled in by bots. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
              <label>
                Website <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <Field label="What's it about?">
              <select name="topic" className="input" defaultValue={preset}>
                {CONTACT_TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name">
                <input name="name" className="input" required autoComplete="name" />
              </Field>
              <Field label="Email">
                <input name="email" type="email" className="input" required autoComplete="email" />
              </Field>
            </div>
            <Field label="Phone (optional)">
              <input name="phone" type="tel" className="input" autoComplete="tel" />
            </Field>
            <Field label="Message">
              <textarea name="message" className="input" rows={6} required minLength={10} maxLength={4000} placeholder="Team name, how many players, questions…" />
            </Field>
            <Submit className="w-full py-3.5" pendingText="Sending…">
              Send message
            </Submit>
          </ActionForm>
        </section>
        <aside className="space-y-4">
          <div className="card p-6">
            <p className="eyebrow">Fastest reply</p>
            <h2 className="display mt-2 text-3xl">WhatsApp us</h2>
            <p className="mt-2 text-sm text-muted">On matchdays this is the quickest way to reach the organizers.</p>
            <a className="btn-gold mt-4 w-full" href={LEAGUE.whatsappLink} target="_blank" rel="noreferrer">
              <WhatsappIcon size={18} /> {LEAGUE.whatsapp}
            </a>
          </div>
          <div className="card grid gap-3 p-6 text-sm">
            <a className="btn-ghost justify-start" href={`mailto:${LEAGUE.email}`}>
              <MailIcon size={16} /> {LEAGUE.email}
            </a>
            <a className="btn-ghost justify-start" href={LEAGUE.instagramUrl} target="_blank" rel="noreferrer">
              <InstagramIcon size={16} /> @{LEAGUE.instagram}
            </a>
            <a className="btn-ghost justify-start" href={LEAGUE.facebookUrl} target="_blank" rel="noreferrer">
              <FacebookIcon size={16} /> @{LEAGUE.facebook}
            </a>
            <a className="btn-ghost justify-start" href={LEAGUE.tiktokUrl} target="_blank" rel="noreferrer">
              <TiktokIcon size={16} /> @{LEAGUE.tiktok} on TikTok
            </a>
            <p className="pt-2 text-xs text-subtle">
              Matches at the {LEAGUE.venue}, {LEAGUE.city}. Run by {LEAGUE.organizer}.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
