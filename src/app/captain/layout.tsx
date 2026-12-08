import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Captain", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function CaptainLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  return (
    <div className="hex-bg min-h-dvh">
      <header className="border-b border-line bg-ink/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
          <Logo />
          {me ? (
            <form action={logout} className="flex items-center gap-3">
              <span className="hidden text-xs text-muted sm:inline">{me.email}</span>
              <button className="btn-ghost btn-sm">Log out</button>
            </form>
          ) : (
            <span className="text-xs font-bold uppercase tracking-[.2em] text-gold">Captain</span>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-10">{children}</main>
    </div>
  );
}
