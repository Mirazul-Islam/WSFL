import { cn } from "@/lib/utils";

/*
 * Loading placeholders. Each public page gets one shaped like the real thing (same hero height, same
 * grid), so tapping a link switches at once and the page fills in without jumping.
 */

export function Bone({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn("animate-pulse rounded-xl bg-white/[.06]", className)} style={style} />;
}

const wrap = "mx-auto max-w-7xl px-4 sm:px-6";
const narrowWrap = "mx-auto max-w-5xl px-4 sm:px-6";

/** The dark page header most public pages share: eyebrow, big title, one or two lines of text. */
export function HeroSkeleton({ aside, center = false, tall = false, narrow = false, children }: { aside?: React.ReactNode; center?: boolean; tall?: boolean; narrow?: boolean; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden border-b border-line">
      <div className="hex-bg absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_30%_30%,black,transparent_70%)]" />
      <div className={cn(narrow ? narrowWrap : wrap, "pb-10 pt-10 md:pb-16 md:pt-16", !!aside && "grid items-center gap-8 lg:grid-cols-2", tall && "md:py-24")}>
        <div className={cn(center && "flex flex-col items-center text-center")}>
          <Bone className="h-3 w-40 rounded-full" />
          <Bone className={cn("mt-4 h-14 w-4/5 max-w-xl sm:h-20", center && "max-w-2xl")} />
          {tall && <Bone className="mt-3 h-14 w-3/5 max-w-lg sm:h-20" />}
          <Bone className="mt-5 h-3.5 w-full max-w-lg rounded-full" />
          <Bone className="mt-2 h-3.5 w-2/3 max-w-sm rounded-full" />
          {children}
        </div>
        {aside && <div className="hidden lg:block">{aside}</div>}
      </div>
    </section>
  );
}

function Row({ className }: { className?: string }) {
  return <Bone className={cn("h-14", className)} />;
}

/** Fallback for text pages (about, contact, privacy, terms). */
export function PageSkeleton({ variant = "site" }: { variant?: "site" | "staff" }) {
  if (variant === "staff") {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading">
        <Bone className="h-10 w-56 sm:h-12" />
        <Bone className="h-3.5 w-72 max-w-full rounded-full" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Bone key={i} className="h-24" />)}
        </div>
        <Bone className="h-64" />
      </div>
    );
  }
  return (
    <Page>
      <HeroSkeleton />
      <div className={cn(wrap, "grid gap-6 pt-10 lg:grid-cols-[1.6fr_1fr]")}>
        <div className="space-y-3">
          <Bone className="h-8 w-1/2" />
          {[100, 96, 92, 98, 70].map((w, i) => <Bone key={i} className="h-3.5 rounded-full" style={{ width: `${w}%` }} />)}
          <Bone className="mt-6 h-8 w-2/5" />
          {[95, 99, 85].map((w, i) => <Bone key={i} className="h-3.5 rounded-full" style={{ width: `${w}%` }} />)}
        </div>
        <Bone className="h-72" />
      </div>
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="pb-16" aria-busy="true" aria-label="Loading">
      {children}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <Page>
      <section className="border-b border-line">
        <div className={cn(wrap, "grid items-center gap-10 py-14 md:py-24 lg:grid-cols-[1.2fr_1fr]")}>
          <div>
            <Bone className="h-5 w-36 rounded-full" />
            <Bone className="mt-5 h-16 w-3/4 sm:h-24" />
            <Bone className="mt-3 h-16 w-full max-w-lg sm:h-24" />
            <Bone className="mt-6 h-3.5 w-full max-w-md rounded-full" />
            <div className="mt-6 flex gap-3">
              <Bone className="h-11 w-28" />
              <Bone className="h-11 w-24" />
              <Bone className="h-11 w-36" />
            </div>
          </div>
          <Bone className="hidden h-52 rounded-2xl lg:block" />
        </div>
        <Bone className="h-10 rounded-none" />
      </section>
      <div className={cn(wrap, "pt-12")}>
        <Bone className="h-3 w-40 rounded-full" />
        <Bone className="mt-3 h-10 w-80 max-w-full" />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Bone key={i} className="h-40 rounded-2xl" />)}
        </div>
      </div>
    </Page>
  );
}

export function MatchesSkeleton() {
  return (
    <Page>
      <HeroSkeleton />
      <div className={cn(narrowWrap, "pt-8")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Bone className="h-10 w-48 rounded-full" />
          <Bone className="h-8 w-80 max-w-full rounded-full" />
        </div>
        <div className="mt-8 space-y-3">
          <Bone className="h-3 w-24 rounded-full" />
          {Array.from({ length: 5 }, (_, i) => <Row key={i} className="h-16" />)}
          <Bone className="mt-6 h-3 w-40 rounded-full" />
          {Array.from({ length: 2 }, (_, i) => <Row key={i} className="h-16" />)}
        </div>
      </div>
    </Page>
  );
}

export function MatchSkeleton() {
  return (
    <Page>
      <section className="border-b border-line">
        <div className={cn(wrap, "py-10 md:py-16")}>
          <div className="flex justify-center gap-2">
            {[16, 36, 16].map((w, i) => <Bone key={i} className="h-6 rounded-full" style={{ width: `${w * 0.25}rem` }} />)}
          </div>
          <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="flex flex-col items-center gap-3">
              <Bone className="size-16 sm:size-24" />
              <Bone className="h-6 w-28 sm:w-40" />
            </div>
            <div className="flex gap-2">
              <Bone className="h-20 w-14 sm:h-28 sm:w-20" />
              <Bone className="h-20 w-14 sm:h-28 sm:w-20" />
            </div>
            <div className="flex flex-col items-center gap-3">
              <Bone className="size-16 sm:size-24" />
              <Bone className="h-6 w-28 sm:w-40" />
            </div>
          </div>
          <Bone className="mx-auto mt-16 h-2 w-full max-w-3xl rounded-full" />
          <div className="mt-10 flex justify-center gap-2">{[0, 1, 2].map((i) => <Bone key={i} className="h-7 w-20 rounded-lg" />)}</div>
        </div>
      </section>
      <div className={cn(wrap, "grid gap-8 pt-10 lg:grid-cols-2")}>
        <div className="space-y-3">
          <Bone className="h-8 w-40" />
          {Array.from({ length: 4 }, (_, i) => <Row key={i} />)}
        </div>
        <div className="space-y-3">
          <Bone className="h-8 w-40" />
          <Bone className="h-48" />
        </div>
      </div>
    </Page>
  );
}

export function StandingsSkeleton() {
  return (
    <Page>
      <HeroSkeleton narrow>
        <Bone className="mt-6 h-2 w-72 max-w-full rounded-full" />
      </HeroSkeleton>
      <div className={cn(narrowWrap, "space-y-8 pt-10")}>
        {[0, 1].map((g) => (
          <div key={g} className="rounded-2xl border border-line p-4">
            <Bone className="h-8 w-32" />
            <div className="mt-4 space-y-2">
              {Array.from({ length: 5 }, (_, i) => <Row key={i} className="h-12" />)}
            </div>
          </div>
        ))}
      </div>
    </Page>
  );
}

export function TeamsSkeleton() {
  return (
    <Page>
      <HeroSkeleton />
      <div className={cn(wrap, "space-y-12 pt-10")}>
        {[0, 1].map((g) => (
          <section key={g}>
            <Bone className="mb-4 h-8 w-32" />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
              {Array.from({ length: 5 }, (_, i) => <Bone key={i} className="aspect-[3/4] rounded-[20px]" style={{ animationDelay: `${i * 60}ms` }} />)}
            </div>
          </section>
        ))}
      </div>
    </Page>
  );
}

export function TeamSkeleton() {
  return (
    <Page>
      <section className="border-b border-line">
        <div className={cn(wrap, "pb-10 pt-10 md:pb-14 md:pt-16")}>
          <Bone className="h-3 w-24 rounded-full" />
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <Bone className="size-20 sm:size-28" />
            <div className="flex-1">
              <Bone className="h-3 w-28 rounded-full" />
              <Bone className="mt-3 h-12 w-3/4 max-w-xl sm:h-20" />
              <Bone className="mt-3 h-3.5 w-40 rounded-full" />
            </div>
            <Bone className="h-16 w-full sm:w-80" />
          </div>
        </div>
      </section>
      <div className={cn(wrap, "pt-10")}>
        <Bone className="h-3 w-48 rounded-full" />
        <Bone className="mb-5 mt-2 h-9 w-40" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => <Bone key={i} className="aspect-[3/4] rounded-[18px]" style={{ animationDelay: `${i * 50}ms` }} />)}
        </div>
      </div>
    </Page>
  );
}

export function StatsSkeleton() {
  return (
    <Page>
      <HeroSkeleton
        aside={
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, i) => <Bone key={i} className="h-20 rounded-2xl" />)}
          </div>
        }
      >
        <Bone className="mt-6 h-16 w-72 max-w-full" />
      </HeroSkeleton>
      <div className={cn(wrap, "pt-10")}>
        <Bone className="h-3 w-28 rounded-full" />
        <Bone className="mt-2 h-9 w-36" />
        <div className="mt-5 space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Bone className="size-9 rounded-full" />
              <Bone className="h-4 w-36 rounded-full" />
              <Bone className="h-5 flex-1 rounded-full" style={{ maxWidth: `${90 - i * 9}%` }} />
            </div>
          ))}
        </div>
      </div>
    </Page>
  );
}

export function RulesSkeleton() {
  return (
    <Page>
      <HeroSkeleton>
        <Bone className="mt-6 h-14 w-full max-w-xl" />
      </HeroSkeleton>
      <div className={cn(wrap, "pt-10")}>
        <Bone className="h-3 w-28 rounded-full" />
        <Bone className="mt-2 h-9 w-64 max-w-full" />
        <div className="mt-5 flex gap-4 overflow-hidden">
          {Array.from({ length: 5 }, (_, i) => <Bone key={i} className="h-64 w-56 shrink-0 rounded-2xl" />)}
        </div>
      </div>
    </Page>
  );
}

export function ChampionsSkeleton() {
  return (
    <Page>
      <HeroSkeleton center tall>
        <div className="mt-8 grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Bone key={i} className="h-20" />)}
        </div>
      </HeroSkeleton>
      <div className={cn(wrap, "grid gap-4 pt-10 sm:grid-cols-2 lg:grid-cols-3")}>
        {Array.from({ length: 6 }, (_, i) => <Bone key={i} className="h-56 rounded-2xl" />)}
      </div>
    </Page>
  );
}

export function SponsorsSkeleton() {
  return (
    <Page>
      <HeroSkeleton />
      <div className={cn(wrap, "pt-10")}>
        <Bone className="h-3 w-28 rounded-full" />
        <Bone className="mt-4 h-40 rounded-2xl" />
        <div className="mt-12 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            <Bone className="h-12 w-4/5" />
            <Bone className="h-12 w-3/5" />
            <Bone className="h-3.5 w-full rounded-full" />
            <Bone className="h-3.5 w-5/6 rounded-full" />
          </div>
          <Bone className="h-64 rounded-2xl" />
        </div>
      </div>
    </Page>
  );
}

export function OfficialsSkeleton() {
  return (
    <Page>
      <HeroSkeleton />
      <div className={cn(wrap, "pt-10")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <Bone key={i} className="h-56 rounded-2xl" />)}
        </div>
        <div className="mt-12 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Bone className="h-56 rounded-2xl" />
          <Bone className="h-56 rounded-2xl" />
        </div>
      </div>
    </Page>
  );
}

export function LawsSkeleton() {
  return (
    <Page>
      <HeroSkeleton tall aside={<Bone className="h-72 rounded-2xl" />}>
        <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-2">
          {Array.from({ length: 6 }, (_, i) => <Bone key={i} className="h-14" />)}
        </div>
      </HeroSkeleton>
      <div className={cn(wrap, "space-y-3 pt-10")}>
        <Bone className="h-12 w-full max-w-md rounded-full" />
        {Array.from({ length: 6 }, (_, i) => <Row key={i} />)}
      </div>
    </Page>
  );
}
