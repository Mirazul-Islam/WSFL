import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { players, teams } from "@/db/schema";
import { TeamBadge } from "@/components/team-badge";
import { WaiverForm } from "@/components/waiver-form";
import { LEAGUE } from "@/lib/league";
import { formatFull } from "@/lib/time";
import { WAIVER_TITLE, WAIVER_VERSION } from "@/lib/waiver";

export default async function WaiverPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ signed?: string }> }) {
  const { token } = await params;
  const { signed } = await searchParams;

  if (token === "preview") {
    return (
      <Intro title="Waiver preview" sub={`Version ${WAIVER_VERSION}`}>
        <WaiverForm token="" defaults={{ name: "", dob: "", email: "", phone: "" }} preview />
      </Intro>
    );
  }

  const player = await db.query.players.findFirst({ where: eq(players.waiverToken, token), with: { team: true, waiver: true } });
  if (player) {
    if (player.waiver) {
      return (
        <div className="card p-10 text-center">
          <div className="mx-auto grid size-16 place-items-center rounded-full bg-win/15 text-3xl text-green-400">✓</div>
          <h1 className="display mt-6 text-4xl">{signed ? "You're all set!" : "Already signed"}</h1>
          <p className="mt-3 text-muted">
            {player.waiver.fullName} signed the {player.team.name} waiver on {formatFull(player.waiver.signedAt).replace(/\.$/, "")}.
          </p>
          <p className="mt-1 text-sm text-subtle">See you on the pitch. Shin pads are mandatory!</p>
          <Link href="/" className="btn-gold mt-8">Go to Wise SFL</Link>
        </div>
      );
    }
    return (
      <Intro
        note={player.team.captainName && !player.isCaptain ? `Your captain ${player.team.captainName} added you to the team.` : undefined}
        title={`${player.firstName}, sign your waiver`}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            <TeamBadge team={player.team} size={18} />
            {player.team.name}
            {player.jerseyNumber != null && <span className="text-subtle">· #{player.jerseyNumber}</span>}
          </span>
        }
      >
        <WaiverForm
          token={token}
          defaults={{ name: `${player.firstName} ${player.lastName}`, dob: player.dateOfBirth ?? "", email: player.email ?? "", phone: player.phone ?? "" }}
        />
      </Intro>
    );
  }

  const team = await db.query.teams.findFirst({
    where: eq(teams.waiverToken, token),
    with: { players: { with: { waiver: { columns: { id: true } } }, orderBy: [asc(players.firstName)] } },
  });
  if (!team) notFound();
  const done = team.players.filter((p) => p.waiver).length;
  return (
    <div>
      <div className="mb-8 flex items-center gap-4">
        <TeamBadge team={team} size={64} />
        <div>
          <p className="eyebrow">Player waivers</p>
          <h1 className="display text-4xl">{team.name}</h1>
          <p className="text-sm text-muted">{done} of {team.players.length} signed</p>
        </div>
      </div>
      <p className="mb-4 text-muted">
        Every player signs from their <strong className="text-fg">own personal link</strong>, sent by the captain. Can&apos;t find yours? Ask your captain to resend it.
      </p>
      <div className="card divide-y divide-line">
        {team.players.map((p) => (
          <div key={p.id} className="flex items-center justify-between px-5 py-4">
            <span className={p.waiver ? "text-muted" : "font-semibold"}>{p.firstName} {p.lastName}</span>
            {p.waiver ? <span className="pill bg-win/10 text-green-400">Signed ✓</span> : <span className="pill bg-amber-500/15 text-amber-300">Waiting</span>}
          </div>
        ))}
        {team.players.length === 0 && <p className="px-5 py-8 text-center text-muted">No players registered yet.</p>}
      </div>
      <p className="mt-6 text-sm text-subtle">Not on the list? Ask your captain to add you, or email the league at {LEAGUE.email}.</p>
    </div>
  );
}

function Intro({ title, sub, note, children }: { title: string; sub: React.ReactNode; note?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow">Player waiver</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">{title}</h1>
      <div className="mt-2 text-muted">{sub}</div>
      <p className="mt-2 text-[11px] uppercase leading-relaxed tracking-wider text-subtle">{WAIVER_TITLE}</p>
      <p className="mt-4 text-sm text-muted">{note ? `${note} ` : ""}Takes about 2 minutes. Fill in your details, read each section, and sign with your finger.</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
