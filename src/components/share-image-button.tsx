"use client";

import { useState } from "react";

/**
 * Fetches a generated graphic and hands it to the phone's share sheet (→ Instagram, WhatsApp…).
 * Falls back to a download on desktops that can't share files.
 */
export function ShareImageButton({ src, filename, label, className = "btn-ghost btn-sm" }: { src: string; filename: string; label: string; className?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  return (
    <button
      type="button"
      className={className}
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        try {
          const res = await fetch(src, { cache: "no-store" });
          if (!res.ok) throw new Error(await res.text());
          const blob = await res.blob();
          const file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare?.({ files: [file] })) {
            try {
              await navigator.share({ files: [file] });
            } catch (e) {
              if ((e as Error).name !== "AbortError") throw e;
            }
          } else {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = filename;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          }
          setState("idle");
        } catch {
          setState("error");
          setTimeout(() => setState("idle"), 2500);
        }
      }}
    >
      {state === "busy" ? "Preparing…" : state === "error" ? "Couldn't make image" : label}
    </button>
  );
}
