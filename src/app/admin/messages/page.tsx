import { desc } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { deleteMessage, setMessageHandled } from "@/app/admin/email-actions";
import { ActionButton } from "@/components/forms";
import { AdminHeader, Empty } from "@/components/staff-shell";
import { formatFull } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = { title: "Messages" };

export default async function Messages() {
  const rows = await db.query.contactMessages.findMany({ orderBy: desc(contactMessages.id), limit: 200 });
  const open = rows.filter((r) => !r.handled);
  return (
    <div>
      <AdminHeader title="Messages" sub={`From the website contact form · ${open.length} to answer`} />
      <div className="space-y-3">
        {rows.map((m) => (
          <article key={m.id} className={cn("card p-5", m.handled && "opacity-60")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="pill bg-gold/15 text-gold">{m.topic}</span>
                  {!m.handled && <span className="size-2 rounded-full bg-live" title="Not answered yet" />}
                </p>
                <p className="mt-2 font-semibold">{m.name}</p>
                <p className="text-xs text-muted">
                  <a className="hover:text-gold" href={`mailto:${m.email}`}>{m.email}</a>
                  {m.phone && <> · <a className="hover:text-gold" href={`tel:${m.phone}`}>{m.phone}</a></>} · {formatFull(m.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a className="btn-gold btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic} · Wise SFL`)}&body=${encodeURIComponent(`Hi ${m.name.split(" ")[0]},\n\n\n\n> ${m.message.replace(/\n/g, "\n> ")}`)}`}>
                  Reply
                </a>
                <ActionButton action={setMessageHandled.bind(null, m.id, !m.handled)} className="btn-sm">{m.handled ? "Mark open" : "Done ✓"}</ActionButton>
                <ActionButton action={deleteMessage.bind(null, m.id)} confirm="Delete this message?" variant="danger" className="btn-sm">✕</ActionButton>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-line rounded-xl bg-surface-2 px-4 py-3 text-sm leading-relaxed">{m.message}</p>
          </article>
        ))}
        {rows.length === 0 && (
          <div className="card">
            <Empty icon="✉" title="No messages yet">
              Messages from the website&apos;s contact form show up here (and in the Gmail inbox).
            </Empty>
          </div>
        )}
      </div>
    </div>
  );
}
