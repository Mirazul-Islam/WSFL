import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { FacebookIcon, InstagramIcon, MailIcon, TiktokIcon, TrophyIcon, WhatsappIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { CHAMPIONS, CURRENT_EDITION, LEAGUE } from "@/lib/league";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  const titles = CHAMPIONS.reduce<Record<string, number>>((a, c) => {
    const k = c.team.replace(/ FC$/, "");
    a[k] = (a[k] ?? 0) + 1;
    return a;
  }, {});
  const most = Object.entries(titles).sort((a, b) => b[1] - a[1])[0];

  return (
    <>
      <PageHeader eyebrow="About the league" title={<>Born on the <span className="text-gold">street</span></>}>
        Wise SFL is a community-run street football tournament in {LEAGUE.city}, organised by {LEAGUE.legal.name}, a registered non-profit society.
      </PageHeader>
      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:px-6">
        <section className="grid items-center gap-10 md:grid-cols-[1fr_1.3fr]">
          <div className="card hex-bg flex justify-center p-10">
            <Image src="/brand/wise-sfl-crest.svg" alt="Wise SFL crest" width={280} height={280} />
          </div>
          <div className="space-y-4 text-muted">
            <h2 className="display text-4xl text-fg">{CHAMPIONS.length} editions. One trophy.</h2>
            <p>
              Every winter, 8–12 teams battle it out eight-a-side at the {LEAGUE.venue}. A group stage decides who reaches the semi-finals,
              and the champions lift the trophy and take home $1,000.
            </p>
            <p>
              Registration fees cover facility bookings, referees, bibs, balls, prizes, drinks — and the famous bananas. Every score,
              goal and card is updated live on this website while the match is on.
            </p>
            {most && (
              <p className="text-fg">
                Most titles: <span className="font-semibold text-gold">{most[0]}</span> ({most[1]})
              </p>
            )}
          </div>
        </section>

        <section id="registered" className="card grid scroll-mt-24 items-center gap-8 p-6 sm:p-8 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="eyebrow">Registered non-profit</p>
            <h2 className="display mt-2 text-4xl">{LEAGUE.legal.name}</h2>
            <p className="mt-3 text-muted">
              The league is run by {LEAGUE.legal.name}, {LEAGUE.legal.form}. Registration fees go back into the tournament: facility bookings,
              referees, equipment and prizes.
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-subtle">Registry ID</dt>
                <dd className="mt-0.5 font-semibold">{LEAGUE.legal.registryId}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-subtle">Incorporated</dt>
                <dd className="mt-0.5 font-semibold">{LEAGUE.legal.incorporated}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs uppercase tracking-wider text-subtle">Registered with</dt>
                <dd className="mt-0.5 font-semibold">Nova Scotia Registry of Joint Stock Companies</dd>
              </div>
            </dl>
            <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <Link href="/privacy" className="text-gold hover:text-gold-2">Privacy policy →</Link>
              <Link href="/terms" className="text-gold hover:text-gold-2">Terms of use →</Link>
            </p>
          </div>
          <a href={LEAGUE.legal.certificate} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-xl border border-line bg-white" title="View the certificate of incorporation">
            <Image src={LEAGUE.legal.certificate} alt={`Certificate of Incorporation, ${LEAGUE.legal.name}, Registry ID ${LEAGUE.legal.registryId}`} width={1221} height={1531} className="h-auto w-full transition duration-300 group-hover:scale-[1.02]" sizes="(min-width: 768px) 35vw, 90vw" />
          </a>
        </section>

        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><h2 className="display text-4xl">Hall of champions</h2><Link href="/champions" className="text-sm text-gold">Photos from every final →</Link></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <WhosNext />
            {[...CHAMPIONS].reverse().map((c, i) => (
              <div key={c.edition} className={`card flex items-center gap-4 p-5 ${i === 0 ? "border-gold/50 bg-gold/5" : ""}`}>
                <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold">
                  <TrophyIcon size={22} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-subtle">Edition {String(c.edition).padStart(2, "0")}</p>
                  <p className="display text-xl">{c.team}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="card p-8">
            <p className="eyebrow">Register a team</p>
            <h3 className="display mt-3 text-3xl">${LEAGUE.fees.team} per team</h3>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              <li>• Covers the first {LEAGUE.fees.playersIncluded} players ($80 each); extra players ${LEAGUE.fees.extraPlayer}</li>
              <li>• Rosters of {LEAGUE.roster.min}–{LEAGUE.roster.max} players, max one player under 17</li>
              <li>• Payment by e-transfer to {LEAGUE.email}</li>
              <li>• Every player signs the digital waiver before their first match</li>
            </ul>
          </div>
          <div className="card p-8">
            <p className="eyebrow">Get in touch</p>
            <h3 className="display mt-3 text-3xl">Sponsorship &amp; info</h3>
            <div className="mt-5 grid gap-3 text-sm">
              <a className="btn-ghost justify-start" href={LEAGUE.instagramUrl} target="_blank" rel="noreferrer"><InstagramIcon size={16} /> @{LEAGUE.instagram}</a>
              <a className="btn-ghost justify-start" href={LEAGUE.facebookUrl} target="_blank" rel="noreferrer"><FacebookIcon size={16} /> @{LEAGUE.facebook}</a>
              <a className="btn-ghost justify-start" href={LEAGUE.tiktokUrl} target="_blank" rel="noreferrer"><TiktokIcon size={16} /> @{LEAGUE.tiktok} on TikTok</a>
              <a className="btn-ghost justify-start" href={LEAGUE.whatsappLink} target="_blank" rel="noreferrer"><WhatsappIcon size={16} /> {LEAGUE.whatsapp}</a>
              <a className="btn-ghost justify-start" href={`mailto:${LEAGUE.email}`}><MailIcon size={16} /> {LEAGUE.email}</a>
              <Link className="btn-gold" href="/contact">Send us a message</Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function WhosNext() {
  return (
    <div className="card relative flex items-center gap-4 overflow-hidden border-dashed border-gold/60 p-5">
      <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-gold/20 blur-2xl" />
      <div className="grid size-12 shrink-0 place-items-center rounded-xl border-2 border-dashed border-gold/60 font-display text-2xl text-gold">?</div>
      <div>
        <p className="text-[11px] uppercase tracking-widest text-gold">Edition {CURRENT_EDITION} · In progress</p>
        <p className="display text-xl">Who&apos;s next?</p>
      </div>
    </div>
  );
}
