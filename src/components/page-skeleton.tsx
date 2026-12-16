/** Shown instantly while a page loads, so a tap always does something. */
export function PageSkeleton({ variant = "site" }: { variant?: "site" | "staff" }) {
  const bar = "animate-pulse rounded-xl bg-white/[.06]";
  return (
    <div className={variant === "site" ? "mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 md:pt-16" : "space-y-6"} aria-busy="true" aria-label="Loading">
      <div className={`${bar} h-3 w-32`} />
      <div className={`${bar} mt-4 h-12 w-2/3 max-w-md sm:h-16`} />
      <div className={`${bar} mt-4 h-4 w-full max-w-lg`} />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={`${bar} h-28 sm:h-36`} style={{ animationDelay: `${i * 60}ms` }} />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
