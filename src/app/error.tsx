"use client";

import { useEffect } from "react";
import { isNetworkError } from "@/lib/net";

/** Shown instead of Next's bare "Application error" when a page crashes in the browser. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  const offline = isNetworkError(error);
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="eyebrow">{offline ? "Connection problem" : "Something went wrong"}</p>
      <h1 className="display text-3xl">{offline ? "Couldn't reach Wise SFL" : "That didn't work"}</h1>
      <p className="text-sm text-muted">
        {offline ? "Check your internet connection, then try again." : "Please try again. If it keeps happening, let us know through the contact form at wsfl.ca/contact."}
      </p>
      <div className="flex gap-2">
        <button className="btn-gold" onClick={() => reset()}>Try again</button>
        <button className="btn-ghost" onClick={() => window.location.reload()}>Reload page</button>
      </div>
    </div>
  );
}
