import Link from "next/link";
import { ActionForm, Field, Submit } from "@/components/forms";
import { checkResetToken } from "@/lib/reset-token";
import { resetPassword } from "../actions";

export const metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const u = await checkResetToken(t);
  return (
    <div className="card p-7 sm:p-9">
      <p className="eyebrow">Wise SFL account</p>
      <h1 className="display mt-2 text-4xl">{u ? `Hi ${u.name.split(" ")[0]}` : "Link expired"}</h1>
      {u ? (
        <ActionForm action={resetPassword} className="mt-6 space-y-4">
          <input type="hidden" name="t" value={t} />
          <p className="text-sm text-muted">Choose a new password for {u.email}.</p>
          <Field label="New password" hint="At least 8 characters.">
            <input className="input" type="password" name="password" autoComplete="new-password" minLength={8} required autoFocus />
          </Field>
          <Field label="Type it again">
            <input className="input" type="password" name="confirm" autoComplete="new-password" minLength={8} required />
          </Field>
          <Submit className="w-full py-3" pendingText="Saving…">Save and sign in</Submit>
        </ActionForm>
      ) : (
        <p className="mt-4 text-sm text-muted">
          This link has expired or was already used. <Link href="/forgot" className="text-gold">Request a new one</Link>.
        </p>
      )}
    </div>
  );
}
