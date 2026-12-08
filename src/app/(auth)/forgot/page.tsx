import Link from "next/link";
import { ActionForm, Field, Submit } from "@/components/forms";
import { requestPasswordReset } from "../actions";

export const metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return (
    <div className="card p-7 sm:p-9">
      <p className="eyebrow">Captains, referees &amp; admins</p>
      <h1 className="display mt-2 text-4xl">Forgot password</h1>
      <p className="mt-2 text-sm text-muted">Enter the email you log in with and we&apos;ll send you a link to choose a new password.</p>
      <ActionForm action={requestPasswordReset} className="mt-6 space-y-4">
        <Field label="Email">
          <input className="input" type="email" name="email" autoComplete="email" required autoFocus />
        </Field>
        <Submit className="w-full py-3" pendingText="Sending…">Email me a reset link</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-xs text-subtle">
        <Link href="/login" className="text-muted hover:text-fg">← Back to login</Link>
      </p>
    </div>
  );
}
