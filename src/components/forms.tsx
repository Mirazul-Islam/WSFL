"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { safely } from "@/lib/net";

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

/** Form bound to a server action that returns { ok | error }; shows the message inline. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  confirm,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
}) {
  const failed = useRef(false);
  const [state, formAction] = useActionState(async (prev: ActionResult, fd: FormData) => {
    const r = await safely(() => action(prev, fd));
    failed.current = !!r?.error;
    return r;
  }, null);
  const ref = useRef<HTMLFormElement>(null);
  // React clears a form after its action runs; keep what was typed when the server sent back an error.
  // (A native listener: React's own onReset doesn't fire for the reset it does itself.)
  useEffect(() => {
    const form = ref.current;
    const keep = (e: Event) => {
      if (failed.current) e.preventDefault();
    };
    form?.addEventListener("reset", keep);
    return () => form?.removeEventListener("reset", keep);
  }, []);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      {state?.error && <p className="mt-3 rounded-lg border border-loss/30 bg-loss/10 px-3 py-2 text-sm text-red-300">{state.error}</p>}
      {state?.ok && <p className="mt-3 select-text whitespace-pre-line rounded-lg border border-win/30 bg-win/10 px-3 py-2 text-sm text-green-300">{state.ok}</p>}
    </form>
  );
}

export function Submit({ children, className, variant = "gold", pendingText, disabled }: { children: React.ReactNode; className?: string; variant?: "gold" | "ghost" | "danger"; pendingText?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} className={cn(variant === "gold" ? "btn-gold" : variant === "ghost" ? "btn-ghost" : "btn-danger", className)}>
      {pending ? (pendingText ?? "Saving…") : children}
    </button>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-subtle">{hint}</span>}
    </label>
  );
}

/** Button that runs a bound server action (no fields), with optional confirm prompt. */
export function ActionButton({
  action,
  children,
  className,
  confirm,
  variant = "ghost",
}: {
  action: () => Promise<ActionResult | void>;
  children: React.ReactNode;
  className?: string;
  confirm?: string;
  variant?: "gold" | "ghost" | "danger";
}) {
  const [state, formAction] = useActionState(async () => (await safely(action)) ?? null, null);
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className="inline-flex flex-col items-start"
    >
      <Submit variant={variant} className={className} pendingText="…">
        {children}
      </Submit>
      {state?.error && <span className="mt-1 max-w-64 text-xs text-red-300">{state.error}</span>}
      {state?.ok && <span className="mt-1 max-w-64 text-xs text-green-400">{state.ok}</span>}
    </form>
  );
}
