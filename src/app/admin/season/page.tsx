import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { groups, seasons } from "@/db/schema";
import { addGroup, deleteGroup, importOfficialSchedule, saveSeason } from "@/app/admin/actions";
import { ActionButton, ActionForm, Field, Submit } from "@/components/forms";
import { AdminHeader, Panel } from "@/components/staff-shell";

export const metadata = { title: "Season" };

export default async function SeasonPage({ searchParams }: { searchParams: Promise<{ id?: string; new?: string }> }) {
  const sp = await searchParams;
  const all = await db.query.seasons.findMany({ orderBy: desc(seasons.id) });
  const current = sp.new ? undefined : all.find((s) => s.id === Number(sp.id)) ?? all.find((s) => s.isActive) ?? all[0];
  const groupList = current ? await db.query.groups.findMany({ where: eq(groups.seasonId, current.id), orderBy: asc(groups.sortOrder) }) : [];

  return (
    <div className="space-y-6">
      <AdminHeader title="Season" sub="Tournament settings, groups and archive">
        <Link href="/admin/season?new=1" className="btn-ghost">+ New season</Link>
      </AdminHeader>
      {all.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {all.map((s) => (
            <Link key={s.id} href={`/admin/season?id=${s.id}`} className={`pill border px-3 py-1.5 ${s.id === current?.id ? "border-gold text-gold" : "border-line text-muted"}`}>
              {s.name} · {s.label} {s.isActive && "●"}
            </Link>
          ))}
        </div>
      )}
      <Panel title={current ? `${current.name} · ${current.label}` : "New season"}>
        <ActionForm action={saveSeason} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {current && <input type="hidden" name="id" value={current.id} />}
          <Field label="Name"><input className="input" name="name" defaultValue={current?.name ?? ""} placeholder="14th Annual Tournament" required /></Field>
          <Field label="Label"><input className="input" name="label" defaultValue={current?.label ?? ""} placeholder="Summer 2027" /></Field>
          <Field label="Venue"><input className="input" name="venue" defaultValue={current?.venue ?? "BMO Centre"} /></Field>
          <Field label="Tournament start"><input className="input" type="date" name="startsOn" defaultValue={current?.startsOn ?? ""} /></Field>
          <Field label="Payment deadline"><input className="input" type="date" name="paymentDeadline" defaultValue={current?.paymentDeadline ?? ""} /></Field>
          <Field label="Teams qualifying per group"><input className="input" type="number" min={1} max={8} name="qualifiersPerGroup" defaultValue={current?.qualifiersPerGroup ?? 2} /></Field>
          <Field label="Crossover win points" hint="Group matches are always 3 / 1 / 0."><input className="input" type="number" min={0} max={3} name="crossoverWinPoints" defaultValue={current?.crossoverWinPoints ?? 1} /></Field>
          <Field label="Crossover draw points"><input className="input" type="number" min={0} max={3} name="crossoverDrawPoints" defaultValue={current?.crossoverDrawPoints ?? 0} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={current?.isActive ?? !current} className="size-4 accent-[#FFC21A]" /> Active season (shown on the public site)</label>
          <div className="sm:col-span-2 lg:col-span-3"><Submit>{current ? "Save season" : "Create season"}</Submit></div>
        </ActionForm>
      </Panel>
      <Panel title="Official schedule — 13th Annual Tournament (Winter 2026)">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-2xl text-sm text-muted">
            Loads the 10 teams (Groups A and B) and all 28 matches from the published schedule: 5 crossovers, 20 group matches,
            2 semi-finals and the final (8 Dec 2026 – 3 Feb 2027). Safe to run again — nothing is duplicated.
          </p>
          <ActionForm action={importOfficialSchedule} confirm="Import the official Winter 2026 teams and schedule?">
            <Submit pendingText="Importing…">Import schedule</Submit>
          </ActionForm>
        </div>
      </Panel>
      {current && (
        <Panel title="Groups">
          <div className="mb-4 flex flex-wrap gap-2">
            {groupList.map((g) => (
              <span key={g.id} className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 py-1.5 pl-4 pr-1.5">
                <span className="font-semibold">Group {g.name}</span>
                <ActionButton action={deleteGroup.bind(null, g.id)} confirm={`Delete Group ${g.name}? Teams in it become unassigned.`} variant="danger" className="btn-sm">✕</ActionButton>
              </span>
            ))}
          </div>
          <ActionForm action={addGroup.bind(null, current.id)} resetOnSuccess className="flex max-w-sm gap-2">
            <input className="input" name="name" placeholder="Group name, e.g. C" required />
            <Submit variant="ghost">Add</Submit>
          </ActionForm>
        </Panel>
      )}
    </div>
  );
}
