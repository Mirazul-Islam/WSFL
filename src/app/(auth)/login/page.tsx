import { count } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ActionForm, Field, Submit } from "@/components/forms";
import { getCurrentUser } from "@/lib/auth";
import { login } from "../actions";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; denied?: string }> }) {
  const sp = await searchParams;
  const [{ n }] = await db.select({ n: count() }).from(users);
  if (n === 0) redirect("/setup");
  const me = await getCurrentUser();
  if (me && !sp.denied) redirect(me.role === "admin" ? "/admin" : me.role === "referee" ? "/referee" : me.role === "team" ? "/my-team" : "/");

  return (
    <div className="card p-7 sm:p-9">
      <p className="eyebrow">Captains, referees &amp; admins</p>
      <h1 className="display mt-2 text-4xl">Log in</h1>
      {sp.denied && <p className="mt-4 rounded-lg bg-loss/10 px-3 py-2 text-sm text-red-300">Your account doesn&apos;t have access to that page.</p>}
      <ActionForm action={login} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={sp.next ?? ""} />
        <Field label="Email">
          <input className="input" type="email" name="email" autoComplete="email" required autoFocus />
        </Field>
        <Field label="Password">
          <input className="input" type="password" name="password" autoComplete="current-password" required />
        </Field>
        <Submit className="w-full py-3" pendingText="Signing in…">Sign in</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-xs text-subtle">
        <Link href="/forgot" className="text-muted hover:text-fg">Forgot your password?</Link> · <Link href="/" className="text-muted hover:text-fg">Back to site</Link>
      </p>
    </div>
  );
}
