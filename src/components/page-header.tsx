export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="hex-bg border-b border-line">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="display mt-2 text-5xl md:text-7xl">{title}</h1>
        {children && <div className="mt-4 text-muted">{children}</div>}
      </div>
    </section>
  );
}
