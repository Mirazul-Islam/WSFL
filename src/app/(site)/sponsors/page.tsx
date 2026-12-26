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

const WALL = ["gold", "silver", "bronze"] as const;
type WallTier = (typeof WALL)[number];
/** Higher levels get fewer, bigger plaques per row. */
const GRID: Record<WallTier, string> = { gold: "sm:grid-cols-2", silver: "grid-cols-2 lg:grid-cols-3", bronze: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" };
const HEIGHT: Record<WallTier, string> = { gold: "min-h-60", silver: "min-h-44", bronze: "min-h-32" };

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
  const titleSponsors = list.filter((s) => s.tier === "title");

  return (
    <>
      <PageHeader eyebrow="Partners" title={<>Our <span className="text-gold">sponsors</span></>}>
        The local businesses that keep {LEAGUE.name} running: pitches, referees, balls, prizes and the famous bananas.
      </PageHeader>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:px-6">
        <section aria-label="Sponsor wall" className="space-y-12">
          {titleSponsors.length > 0 && (
            <div className="grid gap-4">
              {titleSponsors.map((s) => (
                <TitleSponsor key={s.id} s={s} />
              ))}
            </div>
          )}
          {WALL.map((tier) => {
            const ss = list.filter((s) => s.tier === tier);
            return (
              <div key={tier} data-tier={tier}>
                <div className="mb-5 flex items-center gap-4">
                  <h2 className="metal-text display text-4xl sm:text-5xl">{tier}</h2>
                  <span className="metal-line h-px flex-1" aria-hidden />
                </div>
                <ul className={cn("grid gap-3 sm:gap-4", GRID[tier])}>
                  {ss.map((s) => (
                    <li key={s.id}>
                      <Plaque s={s} />
                    </li>
                  ))}
                  <li>
                    <Link href="/contact?topic=sponsorship" className={cn("group grid h-full place-items-center rounded-2xl border border-dashed border-line-2 p-4 text-center transition hover:border-[var(--metal)]", HEIGHT[tier])}>
                      <span>
                        <span className="block font-semibold text-muted transition group-hover:text-fg">Your logo here</span>
                        <span className="mt-1 block text-xs text-subtle">Become a {tier} sponsor</span>
                      </span>
                    </Link>
                  </li>
                </ul>
              </div>
            );
          })}
        </section>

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

function Logo({ s, className }: { s: Sponsor; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (s.logo) return <img src={s.logo} alt="" className={cn("object-contain", className)} />;
  return null;
}

function MaybeLink({ s, className, children }: { s: Sponsor; className: string; children: React.ReactNode }) {
  return s.url ? (
    <a href={s.url} target="_blank" rel="noreferrer sponsored" className={className}>
      {children}
    </a>
  ) : (
    <div className={className}>{children}</div>
  );
}

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

function TitleSponsor({ s }: { s: Sponsor }) {
  return (
    <div className="gold-frame rounded-3xl p-[2px]">
      <MaybeLink s={s} className="card-back flex flex-col items-center gap-6 rounded-[22px] p-8 text-center sm:flex-row sm:gap-10 sm:p-10 sm:text-left">
        <Logo s={s} className="size-32 shrink-0 sm:size-44" />
        <span className="min-w-0">
          <span className="eyebrow block">{SPONSOR_TIERS.title.label}</span>
          <span className="display mt-2 block break-words text-5xl sm:text-6xl">{s.name}</span>
          {s.blurb && <span className="mt-3 block max-w-xl text-muted">{s.blurb}</span>}
          {s.url && <span className="mt-3 block text-sm font-semibold text-gold">{host(s.url)} ↗</span>}
        </span>
      </MaybeLink>
    </div>
  );
}

/** One plaque on the wall: a metal frame in the level's colour around the logo. */
function Plaque({ s }: { s: Sponsor }) {
  const tier = s.tier as WallTier;
  return (
    <div className="metal-frame h-full rounded-2xl p-[2px] transition hover:-translate-y-0.5">
      <MaybeLink s={s} className={cn("metal-plate flex h-full flex-col items-center justify-center gap-3 rounded-[14px] p-4 text-center", HEIGHT[tier])}>
        <Logo s={s} className={tier === "gold" ? "h-28 w-full" : tier === "silver" ? "h-20 w-full" : "h-14 w-full"} />
        <span className="min-w-0 max-w-full">
          <span className={cn("display block break-words", tier === "gold" ? "text-3xl" : tier === "silver" ? "text-xl" : "text-lg")}>{s.name}</span>
          {s.blurb && tier === "gold" && <span className="mt-1.5 block text-sm text-muted">{s.blurb}</span>}
          {s.url && tier !== "bronze" && <span className="metal-ink mt-1.5 block truncate text-xs font-semibold">{host(s.url)} ↗</span>}
        </span>
      </MaybeLink>
    </div>
  );
}
