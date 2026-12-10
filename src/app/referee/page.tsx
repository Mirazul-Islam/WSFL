import Link from "next/link";
import { claimMatch, saveMyPhoto } from "./actions";
import { ActionButton, ActionForm, Submit } from "@/components/forms";
import { ImageInput } from "@/components/image-input";
import { AdminHeader } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { RefereeTutorial } from "@/components/referee-tutorial";
import { requireReferee } from "@/lib/auth";
import { getActiveSeason, getMatches, isLive, type MatchWithTeams } from "@/lib/queries";
import { formatDateTime, localDateKey , kickoffTime, kickoffDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = { title: "My matches" };

export default async function RefereeHome() {
  const me = await requireReferee();
  const season = await getActiveSeason();
  const all = season ? await getMatches(season.id) : [];
  const today = localDateKey(new Date());
  const mine = all.filter((m) => me.role === "admin" || m.refereeId === me.id);
  const open = all.filter((m) => !m.refereeId && m.status === "scheduled");
  const live = mine.filter(isLive);
  const todays = mine.filter((m) => !isLive(m) && m.kickoffAt && localDateKey(m.kickoffAt) === today);
  const upcoming = mine.filter((m) => m.status === "scheduled" && m.kickoffAt && localDateKey(m.kickoffAt) > today).slice(0, 12);
  const recent = mine.filter((m) => m.status === "finished").slice(-6).reverse();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <AdminHeader title={`Hi, ${me.name.split(" ")[0]}`} sub={me.role === "admin" ? "As an admin you can run any match." : "Your assigned matches. Tap one to open the live console."} />
      <div className="flex flex-wrap gap-2">
        <RefereeTutorial autoOpen={me.role !== "admin" && !me.tutorialSeenAt} />
        <Link href="/referee/laws" className="btn-ghost btn-sm inline-flex items-center gap-2">
          <span className="grid size-5 place-items-center rounded-full bg-surface-3 text-[11px]" aria-hidden>§</span>
          Laws of the Game
        </Link>
      </div>
      <section className={cn("card flex flex-wrap items-end gap-4 p-4", !me.photo && "border-gold/40")}>
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="font-semibold">{me.photo ? "Your photo" : "Add your photo"}</h2>
          <p className="mt-0.5 text-xs text-muted">Shown next to your name on the match pages of games you referee, so teams know who to look for.</p>
        </div>
        <ActionForm action={saveMyPhoto} className="flex flex-wrap items-end gap-3">
          <ImageInput name="photo" label="Photo" initial={me.photo} round edit="photo" />
          <Submit variant="ghost" pendingText="Saving…">Save photo</Submit>
        </ActionForm>
      </section>
      <Group title="Live now" ms={live} highlight />
      <Group title="Today" ms={todays} />
      <Group title="Upcoming" ms={upcoming} />
      {me.role !== "admin" && open.length > 0 && (
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Unassigned — claim a match</h2>
          <div className="card divide-y divide-line">
            {open.slice(0, 10).map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="flex-1">{m.homeTeam?.name ?? m.homeLabel} v {m.awayTeam?.name ?? m.awayLabel}<span className="block text-xs text-muted">{kickoffDateTime(m)}</span></span>
                <ActionButton action={claimMatch.bind(null, m.id)} className="btn-sm">Claim</ActionButton>
              </div>
            ))}
          </div>
        </section>
      )}
      <Group title="Recently finished" ms={recent} />
      {mine.length === 0 && <div className="card py-14 text-center text-muted">No matches assigned to you yet.</div>}
    </div>
  );
}

function Group({ title, ms, highlight }: { title: string; ms: MatchWithTeams[]; highlight?: boolean }) {
  if (!ms.length) return null;
  return (
    <section>
      <h2 className={cn("mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider", highlight ? "text-live" : "text-muted")}>
        {highlight && <span className="live-dot" />}{title}
      </h2>
      <div className="grid gap-3">
        {ms.map((m) => (
          <Link key={m.id} href={`/referee/matches/${m.id}`} className={cn("card flex min-w-0 items-center gap-3 p-3 sm:gap-4 sm:p-4 transition hover:border-line-2", highlight && "border-live/40")}>
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <TeamBadge team={m.homeTeam} size={30} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.homeTeam?.name ?? m.homeLabel ?? "TBD"} <span className="text-subtle">v</span> {m.awayTeam?.name ?? m.awayLabel ?? "TBD"}</p>
                <p className="text-xs text-muted">{kickoffDateTime(m)}{m.field ? ` · ${m.field}` : ""}</p>
              </div>
              <TeamBadge team={m.awayTeam} size={30} />
            </div>
            <span className="display shrink-0 whitespace-nowrap text-2xl tabular-nums">{m.status === "scheduled" ? "→" : `${m.homeScore}–${m.awayScore}`}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
