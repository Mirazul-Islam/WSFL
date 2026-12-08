import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { AdminHeader } from "@/components/staff-shell";
import { formatFull } from "@/lib/time";

export const metadata = { title: "Activity" };

export default async function Activity() {
  const rows = await db._query.auditLog.findMany({ with: { user: { columns: { name: true } } }, orderBy: desc(auditLog.id), limit: 300 });
  return (
    <div>
      <AdminHeader title="Activity log" sub="Every change made by admins and referees (latest 300)." />
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Details</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap text-xs text-muted">{formatFull(r.createdAt)}</td>
                <td className="whitespace-nowrap">{r.user?.name ?? "System"}</td>
                <td><code className="rounded bg-surface-3 px-1.5 py-0.5 text-xs text-gold-2">{r.action}</code></td>
                <td className="max-w-md truncate text-xs text-muted">{r.details}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="py-10 text-center text-muted">No activity yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
