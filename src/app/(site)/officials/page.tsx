import Link from "next/link";
import type { Metadata } from "next";
import { and, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { matchEvents, users } from "@/db/schema";
import { PageHeader } from "@/components/page-header";
import { TeamBadge } from "@/components/team-badge";
import { LEAGUE } from "@/lib/league";
import { getActiveSeason, getMatches, isLive } from "@/lib/queries";
import { kickoffDateTime } from "@/lib/time";
import { cn, initials } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Match officials",
  description: `The referees who run every ${LEAGUE.name} match: who they are, the games they've taken and their next assignment.`,
};
export const revalidate = 120;

export default async function OfficialsPage() {
  const season = await getActiveSeason();
  const all = season ? await getMatches(season.id) : [];
  // Only public fields: never email, phone or login details.
  const refs = await db
    .select({ id: users.id, name: users.name, photo: users.photo })
    .from(users)
    .where(and(eq(users.active, true), or(eq(users.role, "referee"), eq(users.canReferee, true))));

  const finishedIds = all.filter((m) => m.status === "finished" && m.refereeId).map((m) => m.id);
  const cards = finishedIds.length
    ? await db
        .select({ matchId: matchEvents.matchId, type: matchEvents.type })
        .from(matchEvents)
        .where(and(inArray(matchEvents.matchId, finishedIds), inArray(matchEvents.type, ["yellow", "red"])))
    : [];
  const now = Date.now();

  const rows = refs
    .map((r) => {
      const mine = all.filter((m) => m.refereeId === r.id);
      const done = mine.filter((m) => m.status === "finished");
      const doneIds = new Set(done.map((m) => m.id));
      const live = mine.find(isLive);
      const next = mine.filter((m) => m.status === "scheduled" && m.kickoffAt && m.kickoffAt.getTime() > now - 2 * 3600e3).sort((a, b) => a.kickoffAt!.getTime() - b.kickoffAt!.getTime())[0];
      return {
        ...r,
        done: done.length,
        assigned: mine.length,
        yellow: cards.filter((c) => doneIds.has(c.matchId) && c.type === "yellow").length,
        red: cards.filter((c) => doneIds.has(c.matchId) && c.type === "red").length,
        live,
        next,
      };
    })
    .filter((r) => r.assigned > 0 || r.photo)
    .sort((a, b) => Number(!!b.live) - Number(!!a.live) || b.done - a.done || b.assigned - a.assigned || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader eyebrow={`Match officials · ${season?.label ?? "This season"}`} title={<>The <span className="text-gold">referees</span></>}>
        Every match has a referee in charge, and every decision they make is final. Here&apos;s who is running the games.
      </PageHeader>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:px-6">
        {rows.length ? (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((r) => {
              const m = r.live ?? r.next;
              return (
                <article key={r.id} className={cn("card flex min-w-0 flex-col p-5", r.live && "border-live/50")}>
                  <div className="flex items-center gap-4">
                    {r.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.photo} alt={r.name} className="size-20 shrink-0 rounded-full object-cover ring-2 ring-gold/40" />
                    ) : (
                      <span className="display grid size-20 shrink-0 place-items-center rounded-full bg-surface-3 text-3xl text-gold ring-2 ring-line-2">{initials(r.name)}</span>
                    )}
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-subtle">Referee</p>
                      <h2 className="display truncate text-3xl">{r.name}</h2>
                      {r.live && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-live">
                          <span className="live-dot" /> On the pitch now
                        </p>
                      )}
                    </div>
                  </div>

                  <dl className="mt-5 grid grid-cols-3 overflow-hidden rounded-xl border border-line text-center">
                    <div className="border-r border-line p-2.5">
                      <dd className="display text-2xl">{r.done}</dd>
                      <dt className="text-[10px] uppercase tracking-widest text-subtle">Refereed</dt>
                    </div>
                    <div className="border-r border-line p-2.5">
                      <dd className="display text-2xl text-amber-300">{r.yellow}</dd>
                      <dt className="text-[10px] uppercase tracking-widest text-subtle">Yellows</dt>
                    </div>
                    <div className="p-2.5">
                      <dd className="display text-2xl text-red-400">{r.red}</dd>
                      <dt className="text-[10px] uppercase tracking-widest text-subtle">Reds</dt>
                    </div>
                  </dl>

                  {m ? (
                    <Link href={`/matches/${m.id}`} className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3 text-sm transition hover:border-line-2">
                      <span className="flex -space-x-1.5">
                        <TeamBadge team={m.homeTeam} size={26} />
                        <TeamBadge team={m.awayTeam} size={26} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] uppercase tracking-widest text-subtle">{r.live ? "Now" : "Next game"}</span>
                        <span className="block truncate font-semibold">
                          {m.homeTeam?.name ?? m.homeLabel ?? "TBD"} v {m.awayTeam?.name ?? m.awayLabel ?? "TBD"}
                        </span>
                        <span className="block text-xs text-muted">
                          {kickoffDateTime(m)}
                          {m.field ? ` · ${m.field}` : ""}
                        </span>
                      </span>
                      <span className="text-subtle">→</span>
                    </Link>
                  ) : (
                    <p className="mt-4 rounded-xl border border-dashed border-line p-3 text-center text-xs text-subtle">No upcoming games assigned yet</p>
                  )}
                </article>
              );
            })}
          </section>
        ) : (
          <section className="card py-14 text-center text-muted">Referees for this season will be announced soon.</section>
        )}

        <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="card p-6 sm:p-8">
            <p className="eyebrow">Respect the referee</p>
            <h2 className="display mt-3 text-4xl">No referee, no game</h2>
            <ul className="mt-5 space-y-3 text-sm text-muted">
              {[
                ["Only captains talk to the referee", "Calmly, and only the captain. Everyone else plays."],
                ["Decisions are final", "Video won't change a result, and arguing won't either."],
                ["Zero tolerance", "Abuse of a match official means dismissal, with no appeal."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-gold text-[11px] font-bold text-ink">!</span>
                  <span>
                    <span className="block font-semibold text-fg">{t}</span>
                    {d}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/laws" className="btn-ghost btn-sm">Laws of the Game</Link>
              <Link href="/rules" className="btn-ghost btn-sm">Tournament rules</Link>
            </div>
          </div>
          <div className="card-back flex flex-col justify-center rounded-3xl border border-gold/30 p-6 text-center sm:p-8">
            <p className="eyebrow">Join the team</p>
            <h2 className="display mt-3 text-4xl">Want to referee?</h2>
            <p className="mx-auto mt-3 max-w-sm text-sm text-muted">
              We&apos;re always looking for match officials. Know the game and stay calm under pressure? It&apos;s paid, on-call work: tell us which nights you&apos;re free.
            </p>
            <Link href="/careers" className="btn-gold mx-auto mt-5 inline-flex">
              Apply to referee →
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
