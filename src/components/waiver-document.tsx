import type { Waiver } from "@/db/schema";
import { LEAGUE } from "@/lib/league";
import { formatFull } from "@/lib/time";
import { PHOTO_CONSENT, WAIVER_TITLE, hasPhotoChoice, minorClauseFor, sectionsFor } from "@/lib/waiver";

/** Printable record of a signed waiver. */
export function WaiverDocument({ waiver: w, teamName }: { waiver: Waiver; teamName: string }) {
  return (
    <article className="rounded-2xl bg-white p-8 text-zinc-900 shadow-xl sm:p-12 print:p-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b border-zinc-200 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600">{LEAGUE.organizer}</p>
          <h1 className="mt-1 text-xl font-bold">{WAIVER_TITLE}</h1>
          <p className="mt-1 text-xs text-zinc-500">Version {w.version} · Record #{w.id}</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/wise-sfl-crest.svg" alt="" className="size-16" />
      </header>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-zinc-200 py-6 text-sm">
        {[
          ["Participant", w.fullName], ["Team", teamName], ["Date of birth", w.dateOfBirth], ["Email", w.email ?? "—"], ["Phone", w.phone ?? "—"],
          ["Emergency contact", `${w.emergencyName}${w.emergencyRelation ? ` (${w.emergencyRelation})` : ""} · ${w.emergencyPhone}`], ["Medical conditions", w.medicalNotes || "None disclosed"],
          ...(!["2026.1", "2026.2"].includes(w.version) ? [["Allergies", w.allergies || "None disclosed"], ["Medications", w.medications || "None disclosed"]] : []),
          ["Photo & video consent", hasPhotoChoice(w.version) ? (w.mediaConsent ? "Yes" : "No") : "Yes (part of the agreement)"],
          ...(w.isMinor && w.guardianRelation ? [["Parent / guardian", `${w.guardianName} (${w.guardianRelation}) · ${w.guardianPhone ?? ""} · ${w.guardianEmail ?? ""}`]] : []),
        ].map(([k, v]) => (
          <div key={k}><dt className="text-xs uppercase tracking-wider text-zinc-500">{k}</dt><dd className="font-medium">{v}</dd></div>
        ))}
      </dl>
      <div className="space-y-4 py-6 text-[13px] leading-relaxed text-zinc-700">
        {sectionsFor(w.version).map((s) => (
          <section key={s.id}>
            <h2 className="font-bold text-zinc-900">{s.title}</h2>
            {s.body.map((b, i) => <p key={i} className="mt-1">{b}</p>)}
          </section>
        ))}
        {hasPhotoChoice(w.version) && (
          <section>
            <h2 className="font-bold text-zinc-900">Photo &amp; video (optional)</h2>
            <p className="mt-1">{w.mediaConsent ? "☑ " : "☐ "}{PHOTO_CONSENT}</p>
          </section>
        )}
        {w.isMinor && <p className="font-semibold">{minorClauseFor(w.version)}</p>}
      </div>
      <footer className="grid gap-6 border-t border-zinc-200 pt-6 sm:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-zinc-500">Participant signature</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={w.signature} alt="Signature" className="mt-2 h-24 border-b border-zinc-300 object-contain" />
          <p className="mt-1 text-sm font-medium">{w.fullName}</p>
        </div>
        {w.isMinor && w.guardianSignature && (
          <div>
            <p className="text-xs uppercase tracking-wider text-zinc-500">Parent / guardian signature</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.guardianSignature} alt="Guardian signature" className="mt-2 h-24 border-b border-zinc-300 object-contain" />
            <p className="mt-1 text-sm font-medium">{w.guardianName}</p>
          </div>
        )}
        <p className="text-xs text-zinc-500 sm:col-span-2">
          Signed electronically on {formatFull(w.signedAt)} (Halifax time) · IP {w.ipAddress ?? "unknown"} · {w.userAgent?.slice(0, 120) ?? ""}
        </p>
      </footer>
    </article>
  );
}
