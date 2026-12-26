import { desc } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { jobApplications, type ApplicationStatus } from "@/db/schema";
import { ActionButton } from "@/components/forms";
import { AdminHeader, Empty } from "@/components/staff-shell";
import { formatFull } from "@/lib/time";
import { cn } from "@/lib/utils";
import { deleteApplication, setApplicationStatus } from "./actions";

export const metadata = { title: "Applications" };

const STATUS: Record<ApplicationStatus, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-gold/15 text-gold" },
  contacted: { label: "Contacted", cls: "bg-sky-500/15 text-sky-300" },
  hired: { label: "Hired", cls: "bg-win/15 text-green-300" },
  declined: { label: "Declined", cls: "bg-white/10 text-muted" },
};

export default async function Applications() {
  const rows = await db.query.jobApplications.findMany({ orderBy: desc(jobApplications.id), limit: 200 });
  const fresh = rows.filter((r) => r.status === "new").length;
  return (
    <div>
      <AdminHeader title="Applications" sub={`Referee applications from the careers page · ${fresh} new`}>
        <Link href="/careers" className="btn-ghost" target="_blank">View page ↗</Link>
      </AdminHeader>
      <div className="space-y-3">
        {rows.map((a) => (
          <article key={a.id} className={cn("card p-5", a.status === "declined" && "opacity-60")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <span className={cn("pill", STATUS[a.status].cls)}>{STATUS[a.status].label}</span>
                <p className="mt-2 font-semibold">{a.name}</p>
                <p className="break-words text-xs text-muted">
                  <a className="hover:text-gold" href={`mailto:${a.email}`}>{a.email}</a> · <a className="hover:text-gold" href={`tel:${a.phone}`}>{a.phone}</a> · {formatFull(a.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["contacted", "hired", "declined"] as const).filter((s) => s !== a.status).map((s) => (
                  <ActionButton key={s} action={setApplicationStatus.bind(null, a.id, s)} className="btn-sm">{STATUS[s].label}</ActionButton>
                ))}
                <ActionButton action={deleteApplication.bind(null, a.id)} confirm={`Delete the application from ${a.name}?`} variant="danger" className="btn-sm">✕</ActionButton>
              </div>
            </div>
            <p className="mt-3 text-sm"><span className="text-muted">Available:</span> {a.availability.join(", ")}</p>
            <p className="text-sm"><span className="text-muted">Experience:</span> {a.experience}</p>
            {a.message && <p className="mt-3 whitespace-pre-line break-words rounded-xl bg-surface-2 px-4 py-3 text-sm leading-relaxed">{a.message}</p>}
            {a.status === "hired" && (
              <p className="mt-3 text-xs text-muted">Next: create their referee login in <Link href="/admin/users" className="font-semibold text-gold hover:text-gold-2">Staff accounts</Link>.</p>
            )}
          </article>
        ))}
        {rows.length === 0 && (
          <div className="card">
            <Empty icon="✉" title="No applications yet">Applications from the careers page show up here and in the league inbox.</Empty>
          </div>
        )}
      </div>
    </div>
  );
}
