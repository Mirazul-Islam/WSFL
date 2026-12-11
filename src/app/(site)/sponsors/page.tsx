import Link from "next/link";
import type { Metadata } from "next";
import { count, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { matches, players, teams, type Sponsor } from "@/db/schema";
import { FacebookIcon, InstagramIcon, TiktokIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { CURRENT_EDITION, LEAGUE } from "@/lib/league";
import { getActiveSeason } from "@/lib/queries";
import { SPONSOR_TIERS, getSponsors } from "@/lib/sponsors";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sponsors",
  description: `The businesses that back ${LEAGUE.name}, and how to partner with Halifax's community street football tournament.`,
};
export const revalidate = 300;

export default async function SponsorsPage() {
  const [list, season] = await Promise.all([getSponsors(), getActiveSeason()]);
  let teamCount = 0,
    playerCount = 0,
    matchCount = 0;
  if (season) {
    const teamIds = (await db.select({ id: teams.id }).from(teams).where(eq(teams.seasonId, season.id))).map((t) => t.id);
    teamCount = teamIds.length;
    if (teamIds.length) [{ n: playerCount }] = await db.select({ n: count() }).from(players).where(inArray(players.teamId, teamIds));
    [{ n: matchCount }] = await db.select({ n: count() }).from(matches).where(eq(matches.seasonId, season.id));
  }
  const byTier = (t: Sponsor["tier"]) => list.filter((s) => s.tier === t);

  return (
    <>
      <PageHeader eyebrow="Partners" title={<>Our <span className="text-gold">sponsors</span></>}>
        The local businesses that keep {LEAGUE.name} running: pitches, referees, balls, prizes and the famous bananas.
      </PageHeader>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:px-6">
        {list.length ? (
          <section className="space-y-10">
            {(["title", "gold", "partner"] as const).map((tier) => {
              const ss = byTier(tier);
              if (!ss.length) return null;
              return (
                <div key={tier}>
                  <p className="eyebrow mb-4">{SPONSOR_TIERS[tier].label}{ss.length > 1 && tier !== "title" ? "s" : ""}</p>
                  <div className={cn("grid gap-4", tier === "title" ? "md:grid-cols-1" : tier === "gold" ? "sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4")}>
                    {ss.map((s) => (
                      <SponsorCard key={s.id} s={s} big={tier === "title"} small={tier === "partner"} />
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        ) : (
          <section className="card-back rounded-3xl border border-gold/30 p-8 text-center sm:p-12">
            <p className="eyebrow">Sponsor spot open</p>
            <h2 className="display mt-3 text-4xl sm:text-5xl">Be the first name on this page</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted">
              Every edition of {LEAGUE.name} is run by volunteers on a non-profit budget. Your support goes straight into the tournament.
            </p>
            <Link href="/contact?topic=sponsorship" className="btn-gold mt-6 inline-flex">
              Talk to us about sponsoring
            </Link>
          </section>
        )}

        <section className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <div>
            <p className="eyebrow">Why partner with us</p>
            <h2 className="display mt-3 text-5xl">Halifax&apos;s street football, every winter</h2>
            <p className="mt-4 text-muted">
              {LEAGUE.name} is a community tournament run by {LEAGUE.legal.name}, a registered non-profit society in Nova Scotia. Players,
              families and friends follow every match live on this website and on our socials.
            </p>
            <dl className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-line sm:grid-cols-4">
              {[
                [`${CURRENT_EDITION}th`, "edition"],
                [String(teamCount || "10"), "teams"],
                [playerCount ? String(playerCount) : "150+", "players"],
                [String(matchCount || 28), "matches"],
              ].map(([v, l]) => (
                <div key={l} className="flex flex-col-reverse border-b border-r border-line p-4 sm:border-b-0 [&:nth-child(2n)]:border-r-0 sm:[&:nth-child(2n)]:border-r sm:last:border-r-0">
                  <dt className="text-[10px] uppercase tracking-widest text-subtle">{l}</dt>
                  <dd className="display text-3xl text-gold">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <a href={LEAGUE.instagramUrl} target="_blank" rel="noreferrer" className="btn-ghost btn-sm inline-flex items-center gap-2"><InstagramIcon size={15} />@{LEAGUE.instagram}</a>
              <a href={LEAGUE.tiktokUrl} target="_blank" rel="noreferrer" className="btn-ghost btn-sm inline-flex items-center gap-2"><TiktokIcon size={15} />@{LEAGUE.tiktok}</a>
              <a href={LEAGUE.facebookUrl} target="_blank" rel="noreferrer" className="btn-ghost btn-sm inline-flex items-center gap-2"><FacebookIcon size={15} />Facebook group</a>
            </div>
          </div>

          <div className="card p-6 sm:p-8">
            <h3 className="display text-3xl">What sponsors can get</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              {[
                ["Your logo on every page", "In the footer of wsfl.ca and on this page, linking to your website."],
                ["Shout-outs to our followers", "Posts and stories on Instagram, TikTok and Facebook during the season."],
                ["Matchday presence", "Your name at the venue, the final and the trophy presentation."],
                ["A good cause", "Support a volunteer-run, non-profit community tournament in Halifax."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-gold text-[11px] font-bold text-ink">✓</span>
                  <span>
                    <span className="block font-semibold text-fg">{t}</span>
                    {d}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-subtle">Packages are flexible: cash, prizes, food and drinks, kit or equipment. Tell us what you have in mind.</p>
            <Link href="/contact?topic=sponsorship" className="btn-gold mt-5 inline-flex">
              Become a sponsor →
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

function SponsorCard({ s, big, small }: { s: Sponsor; big?: boolean; small?: boolean }) {
  const inner = (
    <>
      <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/[0.04]", big ? "size-32 sm:size-40" : small ? "size-20" : "size-24")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s.logo ? <img src={s.logo} alt={`${s.name} logo`} className="size-full object-contain p-2" /> : <span className="display px-2 text-center text-xl text-gold">{s.name}</span>}
      </span>
      <span className={cn("min-w-0", small && "text-center")}>
        <span className={cn("display block", big ? "text-4xl sm:text-5xl" : small ? "text-lg" : "text-2xl")}>{s.name}</span>
        {s.blurb && !small && <span className="mt-1 block text-sm text-muted">{s.blurb}</span>}
        {s.url && <span className="mt-2 block text-xs font-semibold text-gold">{new URL(s.url).hostname.replace(/^www\./, "")} ↗</span>}
      </span>
    </>
  );
  const cls = cn(
    "card flex items-center gap-5 p-5 transition hover:border-gold/40",
    big && "card-back border-gold/30 flex-col p-8 text-center sm:flex-row sm:text-left",
    small && "flex-col justify-center gap-3 p-4",
  );
  return s.url ? (
    <a href={s.url} target="_blank" rel="noreferrer sponsored" className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
