"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy link", className = "btn-ghost btn-sm" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          window.prompt("Copy this:", text);
        }
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export function ShareWhatsApp({ text, className = "btn-ghost btn-sm" }: { text: string; className?: string }) {
  return (
    <a className={className} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>
      WhatsApp
    </a>
  );
}
