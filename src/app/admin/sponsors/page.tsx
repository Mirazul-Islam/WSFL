import { asc } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { sponsors, type Sponsor } from "@/db/schema";
import { deleteSponsor, saveSponsor } from "./actions";
import { ActionButton, ActionForm, Field, Submit } from "@/components/forms";
import { ImageInput } from "@/components/image-input";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { SPONSOR_TIERS } from "@/lib/sponsors";

export const metadata = { title: "Sponsors" };

export default async function SponsorsAdmin() {
  const list = await db.query.sponsors.findMany({ orderBy: [asc(sponsors.sortOrder), asc(sponsors.id)] });
  return (
    <div className="space-y-6">
      <AdminHeader title="Sponsors" sub="Shown on the public Sponsors page and in the footer of every page.">
        <Link href="/sponsors" className="btn-ghost" target="_blank">
          View page ↗
        </Link>
      </AdminHeader>

      <Panel title="Add a sponsor">
        <SponsorForm />
      </Panel>

      {list.length > 0 && (
        <Panel title={`Sponsors (${list.length})`}>
          <ul className="-m-5 divide-y divide-line">
            {list.map((s) => (
              <li key={s.id}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3">
                    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-surface-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {s.logo ? <img src={s.logo} alt="" className="size-full object-contain p-1" /> : <span className="text-xs text-subtle">logo</span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{s.name}</span>
                      <span className="text-xs text-muted">
                        {SPONSOR_TIERS[s.tier].label}
                        {!s.active && " · hidden"}
                        {s.url && ` · ${new URL(s.url).hostname.replace(/^www\./, "")}`}
                      </span>
                    </span>
                    <span className="text-xs text-subtle group-open:hidden">Edit ▾</span>
                  </summary>
                  <div className="space-y-3 border-t border-line px-5 py-4">
                    <SponsorForm s={s} />
                    <ActionButton action={deleteSponsor.bind(null, s.id)} variant="danger" confirm={`Remove ${s.name}?`} className="btn-sm">
                      Remove sponsor
                    </ActionButton>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

function SponsorForm({ s }: { s?: Sponsor }) {
  return (
    <ActionForm action={saveSponsor} resetOnSuccess={!s} className="grid gap-4 sm:grid-cols-2">
      {s && <input type="hidden" name="id" value={s.id} />}
      <Field label="Name">
        <input className="input" name="name" defaultValue={s?.name} required />
      </Field>
      <Field label="Level">
        <select className="input" name="tier" defaultValue={s?.tier ?? "partner"}>
          {Object.entries(SPONSOR_TIERS).map(([k, t]) => (
            <option key={k} value={k}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Website (optional)">
        <input className="input" name="url" defaultValue={s?.url ?? ""} placeholder="example.com" inputMode="url" />
      </Field>
      <Field label="Order" hint="Lower numbers show first.">
        <input className="input" type="number" name="sortOrder" defaultValue={s?.sortOrder ?? 0} />
      </Field>
      <Field label="One line about them (optional)" className="sm:col-span-2">
        <input className="input" name="blurb" defaultValue={s?.blurb ?? ""} maxLength={160} placeholder="e.g. Halifax's favourite shawarma, open late after every match" />
      </Field>
      <div className="sm:col-span-2">
        <ImageInput name="logo" label="Logo" initial={s?.logo} edit="logo" teamName={s?.name ?? "Sponsor"} />
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="active" defaultChecked={s?.active ?? true} /> Show on the website
      </label>
      <div className="sm:col-span-2">
        <Submit>{s ? "Save" : "Add sponsor"}</Submit>
      </div>
    </ActionForm>
  );
}
