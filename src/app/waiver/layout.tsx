import { Logo } from "@/components/logo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Player waiver", robots: { index: false } };

export default function WaiverLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="hex-bg min-h-dvh">
      <header className="border-b border-line bg-ink/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4"><Logo /></div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
    </div>
  );
}
