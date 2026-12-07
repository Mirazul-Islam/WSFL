import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ActionForm, Field, Submit } from "@/components/forms";
import { setup } from "../actions";

export const metadata = { title: "Set up" };

export default async function SetupPage() {
  const [{ n }] = await db.select({ n: count() }).from(users);
  if (n > 0) redirect("/login");
  return (
    <div className="card p-7 sm:p-9">
      <p className="eyebrow">First-time setup</p>
      <h1 className="display mt-2 text-4xl">Create the admin account</h1>
      <p className="mt-2 text-sm text-muted">This account has full (super) access. You can add more admins and referees afterwards.</p>
      <ActionForm action={setup} className="mt-6 space-y-4">
        <Field label="Your name"><input className="input" name="name" required /></Field>
        <Field label="Email"><input className="input" type="email" name="email" required /></Field>
        <Field label="Password" hint="At least 8 characters."><input className="input" type="password" name="password" minLength={8} required /></Field>
        <Submit className="w-full py-3">Create admin &amp; continue</Submit>
      </ActionForm>
    </div>
  );
}
