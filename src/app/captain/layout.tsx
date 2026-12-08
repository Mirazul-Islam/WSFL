import { Logo } from "@/components/logo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Captain", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default function CaptainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="hex-bg min-h-dvh">
      <header className="border-b border-line bg-ink/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Logo />
          <span className="text-xs font-bold uppercase tracking-[.2em] text-gold">Captain</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-10">{children}</main>
    </div>
  );
}
