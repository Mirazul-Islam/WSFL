"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { markTutorialSeen } from "@/app/referee/actions";

const SRC = "/tutorials/referee-guide.mp4";
const POSTER = "/tutorials/referee-guide.jpg";

/**
 * "How to referee" video. Opens full-screen automatically the first time a referee logs in
 * (until they watch it or press Skip); afterwards it's one tap away from the "How to use" button.
 */
export function RefereeTutorial({ autoOpen }: { autoOpen: boolean }) {
  // Opened after mount: the overlay is portalled to <body>, which only exists in the browser.
  const [open, setOpen] = useState(false);
  const [ended, setEnded] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const marked = useRef(!autoOpen);

  const markSeen = () => {
    if (marked.current) return;
    marked.current = true;
    markTutorialSeen().catch(() => {});
  };
  const close = () => {
    video.current?.pause();
    markSeen();
    setOpen(false);
  };

  useEffect(() => {
    if (autoOpen) setOpen(true);
  }, [autoOpen]);

  useEffect(() => {
    if (!open) return;
    setEnded(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-ghost btn-sm inline-flex items-center gap-2"
      >
        <span className="grid size-5 place-items-center rounded-full bg-gold text-[10px] text-ink">
          ▶
        </span>
        How to use (2 min video)
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-black/95 backdrop-blur"
            role="dialog"
            aria-label="How to referee on Wise SFL"
          >
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[.2em] text-gold">
                  Referee guide
                </p>
                <p className="truncate text-sm text-muted">
                  {autoOpen && !marked.current
                    ? "Watch this once before your first match."
                    : "Kick-off, goals, cards, clock and full time."}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                className="btn-ghost btn-sm shrink-0"
              >
                {ended ? "Done" : "Skip ✕"}
              </button>
            </div>
            <div className="relative mx-3 mb-3 min-h-0 flex-1">
              <video
                ref={video}
                src={SRC}
                poster={POSTER}
                controls
                playsInline
                preload="metadata"
                className="absolute inset-0 h-full w-full bg-black object-contain"
                onPlay={markSeen}
                onEnded={() => setEnded(true)}
              />
            </div>
            {ended && (
              <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={close}
                  className="btn-gold w-full py-3.5 text-base"
                >
                  Got it, take me to my matches
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
