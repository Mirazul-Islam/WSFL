"use client";

import { useEffect, useRef, useState } from "react";

/** Finger / mouse signature capture. Writes a PNG data URL into a hidden input. */
export function SignaturePad({ name, label = "Signature" }: { name: string; label?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [value, setValue] = useState("");
  const hasInk = useRef(false);

  useEffect(() => {
    const c = canvas.current!;
    let lastWidth = 0;
    const resize = () => {
      const r = c.getBoundingClientRect();
      // Mobile browsers fire resize when the address bar shows/hides — only react to real width changes.
      if (Math.round(r.width) === lastWidth) return;
      lastWidth = Math.round(r.width);
      const previous = c.width ? c.toDataURL("image/png") : null;
      const dpr = window.devicePixelRatio || 1;
      c.width = r.width * dpr;
      c.height = r.height * dpr;
      const ctx = c.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0B0B0E";
      if (previous && hasInk.current) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, r.width, r.height);
          setValue(c.toDataURL("image/png"));
        };
        img.src = previous;
      }
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="label mb-0">{label}</span>
        <button
          type="button"
          className="text-xs font-semibold text-gold hover:text-gold-2"
          onClick={() => {
            const c = canvas.current!;
            c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
            hasInk.current = false;
            setValue("");
          }}
        >
          Clear
        </button>
      </div>
      <div className="relative">
        <canvas
          ref={canvas}
          className="h-40 w-full touch-none rounded-xl border-2 border-dashed border-line-2 bg-white"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = true;
            last.current = pos(e);
          }}
          onPointerMove={(e) => {
            if (!drawing.current || !last.current) return;
            const p = pos(e);
            const ctx = canvas.current!.getContext("2d")!;
            ctx.beginPath();
            ctx.moveTo(last.current.x, last.current.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            last.current = p;
          }}
          onPointerUp={() => {
            drawing.current = false;
            last.current = null;
            hasInk.current = true;
            setValue(canvas.current!.toDataURL("image/png"));
          }}
        />
        {!value && <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-zinc-400">Sign here with your finger or mouse</span>}
        <span className="pointer-events-none absolute inset-x-6 bottom-8 border-b border-zinc-300" />
      </div>
      <input type="hidden" name={name} value={value} />
    </div>
  );
}
