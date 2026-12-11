import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { FacebookIcon, InstagramIcon, MailIcon, TiktokIcon, WhatsappIcon } from "@/components/icons";
import { DesktopNav, MobileNav } from "@/components/site-nav";
import { MORE_NAV, NAV } from "@/lib/nav";
import { getSponsors } from "@/lib/sponsors";
import { LEAGUE } from "@/lib/league";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [me, sponsorList] = await Promise.all([getCurrentUser(), getSponsors()]);
  const dashboard = me ? (me.role === "admin" ? "/admin" : me.role === "referee" ? "/referee" : me.role === "team" ? "/my-team" : null) : null;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <DesktopNav />
          <div className="flex items-center gap-2">
            <a href={LEAGUE.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" className="hidden size-10 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg sm:grid">
              <InstagramIcon />
            </a>
            <a href={LEAGUE.tiktokUrl} target="_blank" rel="noreferrer" aria-label="TikTok" className="hidden size-10 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg sm:grid">
              <TiktokIcon />
            </a>
            {dashboard ? (
              <Link href={dashboard} className="btn-gold hidden sm:inline-flex">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost hidden sm:inline-flex">
                  Log in
                </Link>
                <Link href="/matches" className="btn-gold hidden sm:inline-flex">
                  Fixtures
                </Link>
              </>
            )}
            <Link href={dashboard ?? "/login"} className={dashboard ? "btn-gold px-3 py-2 text-xs sm:hidden" : "btn-ghost px-3 py-2 text-xs sm:hidden"}>
              {dashboard ? "Dashboard" : "Log in"}
            </Link>
            <MobileNav dashboard={dashboard} />
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-24 border-t border-line bg-surface">
        {sponsorList.length > 0 && (
          <div className="border-b border-line">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-4 px-4 py-6 sm:px-6">
              <Link href="/sponsors" className="eyebrow shrink-0 hover:text-gold-2">
                Supported by
              </Link>
              {sponsorList.map((s) => {
                const body = s.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.logo} alt={s.name} title={s.name} className="h-12 w-12 object-contain opacity-80 transition hover:opacity-100" />
                ) : (
                  <span className="display text-xl text-muted transition hover:text-fg">{s.name}</span>
                );
                return s.url ? (
                  <a key={s.id} href={s.url} target="_blank" rel="noreferrer sponsored">
                    {body}
                  </a>
                ) : (
                  <Link key={s.id} href="/sponsors">
                    {body}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-4">
              <Image src="/brand/wise-sfl-crest.svg" alt="" width={72} height={72} />
              <div>
                <p className="display text-3xl">
                  Wise <span className="text-gold">SFL</span>
                </p>
                <p className="text-sm text-muted">Street Football League · {LEAGUE.city}</p>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
              A community tournament run by {LEAGUE.legal.name}, a registered non-profit society in Nova Scotia. Scores, goals and cards update live on this site during every match.
            </p>
          </div>
          <div>
            <p className="eyebrow mb-4">League</p>
            <ul className="grid gap-2 text-sm text-muted">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="hover:text-fg">{n.label}</Link>
                </li>
              ))}
              <li>
                <Link href="/laws" className="hover:text-fg">Laws of the Game</Link>
              </li>
              {MORE_NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="hover:text-fg">{n.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Contact</p>
            <ul className="grid gap-3 text-sm text-muted">
              <li><a className="flex items-center gap-2.5 hover:text-fg" href={LEAGUE.instagramUrl} target="_blank" rel="noreferrer"><InstagramIcon size={16} />@{LEAGUE.instagram}</a></li>
              <li><a className="flex items-center gap-2.5 hover:text-fg" href={LEAGUE.facebookUrl} target="_blank" rel="noreferrer"><FacebookIcon size={16} />{LEAGUE.facebook}</a></li>
              <li><a className="flex items-center gap-2.5 hover:text-fg" href={LEAGUE.tiktokUrl} target="_blank" rel="noreferrer"><TiktokIcon size={16} />@{LEAGUE.tiktok} on TikTok</a></li>
              <li><a className="flex items-center gap-2.5 hover:text-fg" href={LEAGUE.whatsappLink} target="_blank" rel="noreferrer"><WhatsappIcon size={16} />{LEAGUE.whatsapp}</a></li>
              <li><a className="flex items-center gap-2.5 hover:text-fg" href={`mailto:${LEAGUE.email}`}><MailIcon size={16} />{LEAGUE.email}</a></li>
              <li><Link className="font-semibold text-gold hover:text-gold-2" href="/contact">Send us a message →</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-subtle sm:px-6">
            <span>
              © {new Date().getFullYear()} {LEAGUE.legal.name} · <Link href="/about#registered" className="hover:text-fg">Registered non-profit society, Nova Scotia · Registry ID {LEAGUE.legal.registryId}</Link>
            </span>
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              <Link href="/laws" className="hover:text-fg">Laws of the Game</Link>
              <Link href="/privacy" className="hover:text-fg">Privacy</Link>
              <Link href="/terms" className="hover:text-fg">Terms</Link>
              <Link href="/contact" className="hover:text-fg">Contact</Link>
              <Link href="/login" className="hover:text-fg">Captain &amp; staff login</Link>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
