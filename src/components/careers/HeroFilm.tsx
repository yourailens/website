"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  src: string | null;
  poster: string | null;
  caption: string;
};

/** Careers hero film: muted autoplay loop with sound and pause toggles, or a still when only a poster is set. */
export default function HeroFilm({ src, poster, caption }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    video.play().catch(() => {
      /* autoplay blocked: the play button stays available */
    });
  }, [src]);

  if (!src && !poster) return null;

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    const next = !muted;
    video.muted = next;
    setMuted(next);
    if (!next && video.paused) video.play().catch(() => {});
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  const buttonClass =
    "inline-flex h-9 items-center gap-2 rounded-md border border-white/25 bg-black/55 px-3 text-[11px] font-semibold text-white/85 backdrop-blur-md transition hover:border-white/50 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400";

  return (
    <figure className="relative">
      <div className="relative overflow-hidden border border-white/10 bg-black shadow-[0_40px_120px_-40px_rgba(59,130,246,0.45)]">
        <div className="relative aspect-video w-full">
          {src ? (
            <video
              ref={videoRef}
              src={src}
              poster={poster ?? undefined}
              muted={muted}
              loop
              playsInline
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              className="absolute inset-0 h-full w-full object-cover"
              aria-label={caption || "Studio film"}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={poster ?? ""}
              alt={caption || ""}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent"
          />
          {src ? (
            <div className="absolute bottom-3 right-3 flex gap-2 sm:bottom-4 sm:right-4">
              <button type="button" onClick={togglePlay} className={buttonClass} aria-pressed={playing}>
                {playing ? <PauseGlyph /> : <PlayGlyph />}
                <span>{playing ? "Pause" : "Play"}</span>
              </button>
              <button type="button" onClick={toggleSound} className={buttonClass} aria-pressed={!muted}>
                {muted ? <MutedGlyph /> : <SoundGlyph />}
                <span>{muted ? "Sound on" : "Sound off"}</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {caption ? (
        <figcaption className="mt-3 max-w-2xl text-xs leading-relaxed text-white/50">{caption}</figcaption>
      ) : null}
    </figure>
  );
}

function PlayGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
      <path d="M3 1.5v9l7.5-4.5z" fill="currentColor" />
    </svg>
  );
}

function PauseGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
      <rect x="2.5" y="1.5" width="2.5" height="9" fill="currentColor" />
      <rect x="7" y="1.5" width="2.5" height="9" fill="currentColor" />
    </svg>
  );
}

function MutedGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" stroke="none" />
      <path d="M11 6l4 4M15 6l-4 4" strokeLinecap="round" />
    </svg>
  );
}

function SoundGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" stroke="none" />
      <path d="M11.5 5.5a3.5 3.5 0 010 5M13.5 3.5a6.3 6.3 0 010 9" strokeLinecap="round" />
    </svg>
  );
}
