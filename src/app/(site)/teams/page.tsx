import Link from "next/link";
import type { Metadata } from "next";
import { HoloCard } from "@/components/holo-card";
import { SquadCount, kitStyle } from "@/components/sticker";
import { TeamBadge } from "@/components/team-badge";
import { CURRENT_EDITION } from "@/lib/league";
import { getActiveSeason, getGroups, getRosters, getTeams } from "@/lib/public-data";

export const metadata: Metadata = { title: "Teams", description: "Every Wise SFL team and its sticker album." };

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

export default async function TeamsPage() {
  const season = await getActiveSeason();
  const [teamList, groupList] = season ? await Promise.all([getTeams(season.id), getGroups(season.id)]) : [[], []];
  const roster = await getRosters(teamList.map((t) => t.id));
  const album = (teamId: number) => {
    const ps = roster.filter((p) => p.teamId === teamId && p.status !== "banned");
    return { total: ps.length };
  };
  const totalPlayers = teamList.reduce((n, t) => n + album(t.id).total, 0);
  const sections = [
    ...groupList.map((g) => ({ key: g.id, title: `Group ${g.name}`, teams: teamList.filter((t) => t.groupId === g.id) })),
    { key: 0, title: groupList.length ? "Awaiting draw" : "All teams", teams: teamList.filter((t) => !t.groupId) },
  ].filter((s) => s.teams.length);

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="hex-bg absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_40%_40%,black,transparent_75%)]" />
        <div className="beam left-[30%] -z-10" aria-hidden />
        {/* A fan of the clubs' kits behind the title */}
        <div className="pointer-events-none absolute -right-10 top-10 -z-10 hidden h-[34rem] w-[50rem] [mask-image:linear-gradient(to_right,transparent,black_55%)] md:block" aria-hidden>
          {teamList.slice(0, 8).map((t, i) => (
            <div
              key={t.id}
              className="kit absolute top-6 h-72 w-44 rounded-2xl border border-white/10 opacity-50 shadow-2xl"
              style={{ ...kitStyle(t), left: 120 + i * 64, transform: `rotate(${(i - 3.5) * 5}deg) translateY(${Math.abs(i - 3.5) * 8}px)` }}
            />
          ))}
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 md:pb-16 md:pt-16">
          <p className="eyebrow">{season ? `${ordinal(CURRENT_EDITION)} edition · ${season.label}` : "Wise SFL"}</p>
          <h1 className="display mt-3 text-[clamp(3rem,12vw,6.5rem)] leading-[0.9]">
            The <span className="foil-text">album</span>
          </h1>
          <p className="mt-4 max-w-xl text-muted">
            {teamList.length ? `${teamList.length} clubs` : "Every club"}
            {totalPlayers ? `, ${totalPlayers} players` : ""} and one sticker for each of them. Pick a club to open its page of the album.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 pt-10 sm:px-6">
        {sections.map((s) => (
          <section key={s.key}>
            <h2 className="display mb-4 text-3xl">{s.title}</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
              {s.teams.map((t) => {
                const a = album(t.id);
                return (
                  <Link key={t.id} href={`/teams/${t.id}`} className="reveal block">
                    <HoloCard className="rounded-[20px] p-[3px]">
                      <div className="relative flex aspect-[3/4] flex-col overflow-hidden rounded-[17px] border border-white/10">
                        <div className="kit absolute inset-0" style={kitStyle(t)} />
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/10 to-black/85" />
                        <div className="relative flex flex-1 items-center justify-center pt-4">
                          <div className="drop-shadow-[0_14px_24px_rgba(0,0,0,.55)]">
                            <TeamBadge team={t} size={88} className="sm:hidden" />
                            <TeamBadge team={t} size={112} className="hidden sm:block" />
                          </div>
                        </div>
                        <div className="relative p-3 sm:p-4">
                          <p className="display truncate text-xl leading-tight text-white sm:text-2xl">{t.name}</p>
                          <p className="mt-0.5 truncate text-[11px] text-white/65">{t.captainName ? `Captain · ${t.captainName}` : t.shortName}</p>
                          <SquadCount total={a.total} className="mt-3 border-t border-white/15 pt-2" />
                        </div>
                      </div>
                    </HoloCard>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
        {teamList.length === 0 && <div className="card py-16 text-center text-muted">Teams will be announced soon.</div>}
      </div>
    </>
  );
}
