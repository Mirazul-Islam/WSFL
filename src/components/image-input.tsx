"use client";

import { useEffect, useRef, useState } from "react";

/** Picks an image, downsizes it in the browser and submits it as a small data URL (no file storage needed). */
export function ImageInput({ name, initial, size = 320, label = "Photo", round = false, hint }: { name: string; initial?: string | null; size?: number; label?: string; round?: boolean; hint?: string }) {
  const [value, setValue] = useState(initial ?? "");
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  // When the surrounding form is reset (e.g. after "Add to roster"), clear the picked image too.
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const onReset = () => {
      setValue(initial ?? "");
      setErr("");
      if (file.current) file.current.value = "";
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [initial]);

  async function onPick(f: File | undefined) {
    setErr("");
    if (!f) return;
    if (!f.type.startsWith("image/")) return setErr("Please choose an image file.");
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, size / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, w, h);
      const png = f.type === "image/png" || f.type === "image/svg+xml";
      setValue(c.toDataURL(png ? "image/png" : "image/jpeg", 0.85));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => setErr("Couldn't read that image.");
    img.src = url;
  }

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        <div className={`grid size-16 shrink-0 place-items-center overflow-hidden border border-line-2 bg-surface-2 ${round ? "rounded-full" : "rounded-xl"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" className="size-full object-cover" /> : <span className="text-xs text-subtle">None</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost btn-sm" onClick={() => file.current?.click()}>
            {value ? "Change" : "Upload"}
          </button>
          {value && (
            <button type="button" className="btn-ghost btn-sm" onClick={() => setValue("")}>
              Remove
            </button>
          )}
        </div>
      </div>
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
      <input ref={hidden} type="hidden" name={name} value={value} />
      {hint && !err && <p className="mt-1 text-xs text-subtle">{hint}</p>}
      {err && <p className="mt-1 text-xs text-red-300">{err}</p>}
    </div>
  );
}
