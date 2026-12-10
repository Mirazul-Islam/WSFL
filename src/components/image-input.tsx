"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  analyse,
  encode,
  maxOffset,
  mostlyDark,
  readImage,
  removeBackground,
  renderCrop,
  renderLogo,
  toCanvas,
  trim,
  type Backing,
  type Frame,
  type LogoKind,
} from "@/lib/image-tools";

type Edit = "photo" | "logo";

/**
 * Image field. With `edit`, picking a file opens an editor: "photo" lets the person drag and zoom a square
 * crop; "logo" cleans the logo up (background, margins, centring) and previews it the way the site shows it.
 */
export function ImageInput({
  name,
  initial,
  size = 320,
  label = "Photo",
  round = false,
  hint,
  edit,
  color = "#FFC21A",
  teamName,
}: {
  name: string;
  initial?: string | null;
  size?: number;
  label?: string;
  round?: boolean;
  hint?: string;
  edit?: Edit;
  /** Team colour, for logo backings and rings. */
  color?: string;
  /** Shown next to the logo in the preview. */
  teamName?: string;
}) {
  const [value, setValue] = useState(initial ?? "");
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState<HTMLCanvasElement | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  // After saving, the page sends the stored image back as `initial`: show that.
  const latest = useRef(initial ?? "");
  useEffect(() => {
    latest.current = initial ?? "";
    setValue(initial ?? "");
  }, [initial]);
  // When the surrounding form is reset (e.g. after "Add to roster"), go back to the stored image.
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const onReset = () => {
      // React resets the form before the refreshed page arrives; read the newest value a moment later.
      setTimeout(() => setValue(latest.current), 0);
      setErr("");
      if (file.current) file.current.value = "";
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  async function onPick(f: File | undefined) {
    setErr("");
    if (!f) return;
    if (!f.type.startsWith("image/"))
      return setErr("Please choose an image file.");
    try {
      const img = await readImage(f);
      if (edit) {
        setEditing(toCanvas(img, 1024));
      } else {
        const c = toCanvas(img, size);
        const png = f.type === "image/png" || f.type === "image/svg+xml";
        setValue(c.toDataURL(png ? "image/png" : "image/jpeg", 0.85));
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      if (file.current) file.current.value = "";
    }
  }

  const isLogo = edit === "logo";
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        <div
          className={`grid size-16 shrink-0 place-items-center overflow-hidden border border-line-2 ${isLogo ? "rounded-xl bg-[repeating-conic-gradient(#ffffff0d_0_25%,transparent_0_50%)] bg-[length:12px_12px]" : "bg-surface-2"} ${round ? "rounded-full" : "rounded-xl"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? (
            <img
              src={value}
              alt=""
              className={`size-full ${isLogo ? "object-contain p-1" : "object-cover"}`}
            />
          ) : (
            <span className="text-xs text-subtle">None</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => file.current?.click()}
          >
            {value ? "Change" : "Upload"}
          </button>
          {value && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setValue("")}
            >
              Remove
            </button>
          )}
        </div>
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0])}
      />
      <input ref={hidden} type="hidden" name={name} value={value} />
      {hint && !err && <p className="mt-1 text-xs text-subtle">{hint}</p>}
      {err && <p className="mt-1 text-xs text-red-300">{err}</p>}
      {editing && edit && (
        <ImageStudio
          src={editing}
          mode={edit}
          color={color}
          teamName={teamName}
          onCancel={() => setEditing(null)}
          onDone={(url) => {
            setValue(url);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

const STAGE = 280;

function ImageStudio({
  src,
  mode,
  color,
  teamName,
  onCancel,
  onDone,
}: {
  src: HTMLCanvasElement;
  mode: Edit;
  color: string;
  teamName?: string;
  onCancel: () => void;
  onDone: (url: string) => void;
}) {
  const info = useMemo(
    () =>
      mode === "logo"
        ? analyse(src)
        : { kind: "photo" as LogoKind, bg: [0, 0, 0] },
    [src, mode],
  );
  const crop = mode === "photo" || info.kind === "photo";
  const ring = mode === "logo" ? color : undefined;

  const [removeBg, setRemoveBg] = useState(true);
  const cleaned = useMemo(() => {
    if (crop) return null;
    return trim(
      info.kind === "solid" && removeBg ? removeBackground(src, info.bg) : src,
    );
  }, [src, info, removeBg, crop]);
  const [backing, setBacking] = useState<Backing>(() =>
    cleaned && mostlyDark(cleaned) ? "white" : "none",
  );
  const [scale, setScale] = useState(1);
  const [frame, setFrame] = useState<Frame>({ zoom: 1, x: 0, y: 0 });

  const render = (size: number) =>
    crop
      ? renderCrop(src, frame, size, ring)
      : renderLogo(cleaned!, { size, scale, backing, color });

  const [preview, setPreview] = useState("");
  useEffect(() => {
    setPreview(render(STAGE * 2).toDataURL("image/png"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame, scale, backing, cleaned]);

  // Lock page scroll while open.
  useEffect(() => {
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = o;
    };
  }, []);

  const clamp = (f: Frame): Frame => {
    const m = maxOffset(src, f.zoom);
    return {
      zoom: f.zoom,
      x: Math.max(-m.x, Math.min(m.x, f.x)),
      y: Math.max(-m.y, Math.min(m.y, f.y)),
    };
  };
  const drag = useRef<{ x: number; y: number; f: Frame } | null>(null);
  const onDown = (e: RPointerEvent) => {
    if (!crop) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, f: frame };
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setFrame(
      clamp({
        zoom: d.f.zoom,
        x: d.f.x + (e.clientX - d.x) / STAGE,
        y: d.f.y + (e.clientY - d.y) / STAGE,
      }),
    );
  };
  const onUp = () => (drag.current = null);

  function done() {
    if (mode === "photo") onDone(encode(render(480), "image/jpeg", 250));
    else onDone(encode(render(512), "image/png", 380));
  }

  const title =
    mode === "photo"
      ? "Position the photo"
      : crop
        ? "Position the logo"
        : "Your logo";
  const tip =
    mode === "photo"
      ? "Drag to move, use the slider to zoom. Keep the face in the circle."
      : crop
        ? "This looks like a photo, so it becomes a round crest. Drag to move, slider to zoom."
        : info.kind === "solid"
          ? "We removed the plain background and centred your logo."
          : "We trimmed the empty space and centred your logo.";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex min-h-full items-center justify-center p-3">
        <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-2xl">
          <h2 className="display text-2xl">{title}</h2>
          <p className="mt-1 text-xs text-muted">{tip}</p>

          <div
            className={`relative mx-auto mt-4 touch-none select-none overflow-hidden rounded-xl border border-line-2 ${crop ? "cursor-grab active:cursor-grabbing" : ""} ${mode === "logo" ? "bg-[repeating-conic-gradient(#ffffff12_0_25%,transparent_0_50%)] bg-[length:20px_20px]" : "bg-black"}`}
            style={{ width: STAGE, height: STAGE }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview && (
              <img
                src={preview}
                alt=""
                draggable={false}
                className="pointer-events-none size-full"
              />
            )}
            {mode === "photo" && (
              <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/70 shadow-[0_0_0_999px_rgba(0,0,0,0.5)]" />
            )}
          </div>

          <div className="mt-4 space-y-3">
            {crop ? (
              <label className="block">
                <span className="label">Zoom</span>
                <input
                  type="range"
                  min={1}
                  max={4}
                  step={0.01}
                  value={frame.zoom}
                  onChange={(e) =>
                    setFrame(clamp({ ...frame, zoom: Number(e.target.value) }))
                  }
                  className="w-full accent-[#FFC21A]"
                />
              </label>
            ) : (
              <>
                {info.kind === "solid" && (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={removeBg}
                      onChange={(e) => setRemoveBg(e.target.checked)}
                    />
                    Remove the plain background
                  </label>
                )}
                <label className="block">
                  <span className="label">Size</span>
                  <input
                    type="range"
                    min={0.6}
                    max={1}
                    step={0.01}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full accent-[#FFC21A]"
                  />
                </label>
                <div>
                  <span className="label">Behind the logo</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ["none", "Nothing"],
                        ["white", "White circle"],
                        ["team", "Team colour"],
                      ] as [Backing, string][]
                    ).map(([v, l]) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setBacking(v)}
                        className={`rounded-lg border px-2 py-2 text-xs ${backing === v ? "border-gold bg-gold/15 text-gold" : "border-line-2 text-muted"}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {mode === "logo" && preview && (
              <div>
                <span className="label">How it looks on the site</span>
                <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line-2">
                  {[
                    ["bg-[#0B0B0E]", "text-white"],
                    ["bg-white", "text-zinc-900"],
                  ].map(([bg, fg]) => (
                    <div
                      key={bg}
                      className={`${bg} ${fg} flex flex-col items-center gap-2 p-3`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preview}
                        alt=""
                        className="size-16 object-contain"
                      />
                      <div className="flex max-w-full items-center gap-1.5 text-xs font-semibold">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={preview}
                          alt=""
                          className="size-5 shrink-0 object-contain"
                        />
                        <span className="truncate">
                          {teamName || "Your team"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button type="button" className="btn-gold btn-sm" onClick={done}>
              {mode === "photo" ? "Use this photo" : "Use this logo"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
