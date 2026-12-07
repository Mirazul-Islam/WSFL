import Link from "next/link";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { TeamBadge } from "@/components/team-badge";
import { getActiveSeason, getGroups, getTeams } from "@/lib/queries";

export const metadata: Metadata = { title: "Teams" };

export default async function TeamsPage() {
  const season = await getActiveSeason();
  const [teamList, groupList] = season ? await Promise.all([getTeams(season.id), getGroups(season.id)]) : [[], []];
  const sections = [
    ...groupList.map((g) => ({ key: g.id, title: `Group ${g.name}`, teams: teamList.filter((t) => t.groupId === g.id) })),
    { key: 0, title: groupList.length ? "Awaiting draw" : "All teams", teams: teamList.filter((t) => !t.groupId) },
  ].filter((s) => s.teams.length);

  return (
    <>
      <PageHeader eyebrow={season ? `${season.name} · ${season.label}` : undefined} title="Teams" />
      <div className="mx-auto max-w-7xl space-y-12 px-4 pt-10 sm:px-6">
        {sections.map((s) => (
          <section key={s.key}>
            <h2 className="display mb-4 text-3xl">{s.title}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {s.teams.map((t) => (
                <Link
                  key={t.id}
                  href={`/teams/${t.id}`}
                  className="card group relative overflow-hidden p-6 transition hover:-translate-y-0.5 hover:border-line-2"
                >
                  <div className="absolute inset-x-0 top-0 h-1" style={{ background: t.primaryColor }} />
                  <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full opacity-20 blur-2xl transition group-hover:opacity-35" style={{ background: t.primaryColor }} />
                  <TeamBadge team={t} size={64} />
                  <p className="display mt-5 text-2xl">{t.name}</p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-muted">{t.captainName ? `Captain · ${t.captainName}` : t.shortName}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
        {teamList.length === 0 && <div className="card py-16 text-center text-muted">Teams will be announced soon.</div>}
      </div>
    </>
  );
}
