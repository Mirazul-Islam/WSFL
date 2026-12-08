import { ShareImageButton } from "@/components/share-image-button";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { TeamBadge } from "@/components/team-badge";
import { LEAGUE } from "@/lib/league";
import { getActiveSeason, getMatches, isLive } from "@/lib/queries";
import { formatShortDay, kickoffTime, localToUtc, matchdayKey } from "@/lib/time";

export const metadata = { title: "Instagram graphics" };

function Formats({ base, name }: { base: string; name: string }) {
  const q = base.includes("?") ? "&" : "?";
  return (
    <div className="flex flex-wrap gap-2">
      <ShareImageButton src={`${base}${q}format=story`} filename={`${name}-story.png`} label="Story" className="btn-gold btn-sm" />
      <ShareImageButton src={`${base}${q}format=post`} filename={`${name}-post.png`} label="Post" className="btn-ghost btn-sm" />
    </div>
  );
}

function Preview({ src, alt }: { src: string; alt: string }) {
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line bg-black">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="aspect-[4/5] w-full object-cover object-top" />
    </a>
  );
}

export default async function SharePage() {
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="Instagram graphics" sub="Create a season first." />;
  const matchList = (await getMatches(season.id)).filter((m) => m.kickoffAt && m.status !== "cancelled");
  const today = matchdayKey(new Date());

  const nights = [...new Set(matchList.map((m) => matchdayKey(m.kickoffAt!)))];
  const upcoming = nights.filter((k) => k >= today).slice(0, 3);
  const results = matchList.filter((m) => m.status === "finished" || isLive(m)).reverse().slice(0, 12);

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Instagram graphics"
        sub={`Ready-made story (9:16) and post (4:5) images for @${LEAGUE.instagram}. On a phone, tap a button and pick Instagram from the share sheet.`}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Matchday fixtures" className="xl:col-span-2">
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted">No upcoming matchdays.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
              {upcoming.map((k) => {
                const list = matchList.filter((m) => matchdayKey(m.kickoffAt!) === k);
                const base = `/api/share/fixtures?night=${k}`;
                return (
                  <div key={k} className="space-y-3">
                    <Preview src={`${base}&format=post`} alt={`Fixtures ${k}`} />
                    <div>
                      <p className="text-sm font-semibold sm:text-base">{k === today ? "Tonight" : formatShortDay(localToUtc(k, "12:00"))}</p>
                      <p className="text-xs text-muted">{list.length} match{list.length === 1 ? "" : "es"} · first kick-off {kickoffTime(list[0])}</p>
                    </div>
                    <Formats base={base} name={`wsfl-fixtures-${k}`} />
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel title="Group tables">
          <div className="space-y-3">
            <Preview src="/api/share/table?format=post" alt="Group tables" />
            <p className="text-xs text-muted">Updates with every result. Top two of each group highlighted.</p>
            <Formats base="/api/share/table" name="wsfl-table" />
          </div>
        </Panel>
      </div>

      <Panel title="Results">
        {results.length === 0 ? (
          <p className="text-sm text-muted">Result graphics appear here as soon as a match kicks off.</p>
        ) : (
          <ul className="divide-y divide-line">
            {results.map((m) => (
              <li key={m.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <TeamBadge team={m.homeTeam} size={24} />
                  <span className="whitespace-nowrap font-semibold tabular-nums">
                    {m.homeTeam?.shortName ?? "TBD"} {m.homeScore}–{m.awayScore} {m.awayTeam?.shortName ?? "TBD"}
                  </span>
                  <TeamBadge team={m.awayTeam} size={24} />
                  <span className="whitespace-nowrap text-xs text-muted">{isLive(m) ? "Live" : formatShortDay(m.kickoffAt!)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={`/api/share/result/${m.id}?format=post`} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">
                    Preview
                  </a>
                  <Formats base={`/api/share/result/${m.id}`} name={`wsfl-result-${m.id}`} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
