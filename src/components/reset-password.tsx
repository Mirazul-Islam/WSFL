import { resetUserPassword } from "@/app/admin/actions";
import { ActionForm, Submit } from "@/components/forms";
import { mailReady } from "@/lib/mail";

/** Admin-only: give an account a new password (shown once, optionally emailed). */
export function ResetPassword({ id, compact = false }: { id: number; compact?: boolean }) {
  return (
    <ActionForm action={resetUserPassword} confirm="Give this account a new password? Their current password will stop working." className={compact ? "flex flex-wrap items-center gap-3" : "mt-3 flex flex-wrap items-center gap-4"}>
      <input type="hidden" name="id" value={id} />
      <Submit variant="ghost" className={compact ? "px-3 py-1.5 text-xs" : undefined} pendingText="Resetting…">{compact ? "Reset password" : "Make a new password"}</Submit>
      {mailReady() && (
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" name="email" defaultChecked className="size-4 accent-[#FFC21A]" /> Email it to them
        </label>
      )}
    </ActionForm>
  );
}
