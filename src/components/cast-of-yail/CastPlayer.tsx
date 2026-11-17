"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { CoyailEpisodeKind } from "@/data/cast-of-yail";

type Props = {
  src?: string | null;
  poster?: string | null;
  title: string;
  kind?: CoyailEpisodeKind;
  brandName?: string;
  brandLogo?: string | null;
  mediaType?: "video" | "image" | null;
};

type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type FsDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

function pad(n: number) {
  return String(Math.floor(n)).padStart(2, "0");
}

function formatTime(seconds: number) {
  const s = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return `${pad(s / 60)}:${pad(s % 60)}`;
}

function isVideo(src: string | null | undefined, mediaType?: "video" | "image" | null) {
  if (!src) return false;
  if (mediaType === "image") return false;
  if (mediaType === "video") return true;
  return /\.(mp4|mov|webm|m4v|mkv)(\?|#|$)/i.test(src);
}

export function SpecPlate({
  brandName,
  brandLogo,
  compact = false,
}: {
  brandName?: string;
  brandLogo?: string | null;
  compact?: boolean;
}) {
  return (
    <div className={`flex items-center bg-white text-black ${compact ? "gap-1.5 py-1 pl-1 pr-2" : "gap-2 py-1.5 pl-1.5 pr-3"}`}>
      {brandLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brandLogo}
          alt=""
          className={`bg-white object-contain ${compact ? "h-6 w-6" : "h-9 w-9"}`}
        />
      ) : null}
      <span className="min-w-0 leading-tight">
        <span className="block font-mono text-[9px] tracking-[0.22em] text-blue-700">SPEC AD</span>
        {brandName ? (
          <span className={`block truncate font-heading leading-none ${compact ? "text-xs" : "text-sm"}`}>{brandName}</span>
        ) : null}
      </span>
    </div>
  );
}

export default function CastPlayer({
  src,
  poster,
  title,
  kind = "episode",
  brandName,
  brandLogo,
  mediaType,
}: Props) {
  const shellRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const parked = useRef<{ src: string; at: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const video = isVideo(src, mediaType);
  const progress = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.pause();
    setPlaying(false);
    setTime(0);
    setDuration(0);
  }, [src]);

  useEffect(() => {
    const onChange = () => {
      const doc = document as FsDoc;
      setFullscreen(document.fullscreenElement === shellRef.current || doc.webkitFullscreenElement === shellRef.current);
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  const seekTo = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      const videoEl = videoRef.current;
      if (!track || !videoEl || !Number.isFinite(videoEl.duration)) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      videoEl.currentTime = ratio * videoEl.duration;
      setTime(videoEl.currentTime);
    },
    []
  );

  async function togglePlay() {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (videoEl.paused) {
      if (src && parked.current?.src === src && Math.abs(videoEl.currentTime - parked.current.at) < 0.35) {
        videoEl.currentTime = 0;
      }
      parked.current = null;
      try {
        await videoEl.play();
      } catch {
        videoEl.muted = true;
        setMuted(true);
        try {
          await videoEl.play();
        } catch {
          /* The browser blocked playback. */
        }
      }
    } else {
      videoEl.pause();
    }
  }

  async function toggleFullscreen() {
    const node = shellRef.current as FsEl | null;
    if (!node) return;
    const doc = document as FsDoc;
    const current = document.fullscreenElement || doc.webkitFullscreenElement;
    if (current === node) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else await doc.webkitExitFullscreen?.();
      return;
    }
    if (node.requestFullscreen) await node.requestFullscreen();
    else await node.webkitRequestFullscreen?.();
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      void togglePlay();
    } else if (e.key === "m") {
      setMuted((value) => !value);
    } else if (e.key === "f") {
      void toggleFullscreen();
    } else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && videoRef.current) {
      e.preventDefault();
      const delta = e.key === "ArrowRight" ? 5 : -5;
      videoRef.current.currentTime = Math.min(
        videoRef.current.duration || 0,
        Math.max(0, videoRef.current.currentTime + delta)
      );
    }
  }

  return (
    <div
      ref={shellRef}
      className="coyail-stage relative bg-black outline-none"
      tabIndex={0}
      onKeyDown={onKey}
      aria-label={title}
    >
      <style>{`
        .coyail-stage:fullscreen,
        .coyail-stage:-webkit-full-screen {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #000;
          width: 100%;
          height: 100%;
        }
        .coyail-stage:fullscreen .coyail-frame,
        .coyail-stage:-webkit-full-screen .coyail-frame {
          width: min(100vw, calc(100vh * 4 / 3));
          max-height: 100vh;
        }
        .coyail-sprocket {
          background-image: repeating-linear-gradient(
            90deg,
            transparent 0 10px,
            rgba(255,255,255,0.28) 10px 12px
          );
        }
      `}</style>
      <div className="coyail-frame relative w-full overflow-hidden bg-black" style={{ aspectRatio: "4 / 3" }}>
        {video && src ? (
          <video
            ref={videoRef}
            src={src}
            poster={poster || undefined}
            playsInline
            preload="metadata"
            controls={false}
            controlsList="nodownload noplaybackrate noremoteplayback"
            disablePictureInPicture
            disableRemotePlayback
            muted={muted}
            className="h-full w-full bg-black object-contain"
            onClick={() => void togglePlay()}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => {
              const node = e.currentTarget;
              setDuration(node.duration || 0);
              if (!poster && src && node.duration > 0.6 && parked.current?.src !== src && node.currentTime < 0.2) {
                const at = Math.min(1.25, Math.max(0.4, node.duration * 0.18));
                parked.current = { src, at };
                node.currentTime = at;
              }
            }}
            onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
          />
        ) : src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={title} className="h-full w-full object-contain" draggable={false} />
        ) : poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" className="h-full w-full object-contain" draggable={false} />
        ) : (
          <div className="h-full w-full bg-black" />
        )}

        {kind === "spec_ad" ? (
          <div className="absolute left-3 top-3 z-20 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
            <SpecPlate brandName={brandName} brandLogo={brandLogo} />
          </div>
        ) : null}

        {video && !playing ? (
          <button
            type="button"
            onClick={() => void togglePlay()}
            className="absolute left-1/2 top-1/2 z-20 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/55 text-white backdrop-blur-md"
            style={{
              background: "rgba(255,255,255,0.16)",
              color: "#ffffff",
              boxShadow: "0 0 0 8px rgba(255,255,255,0.08), 0 0 36px rgba(56,189,248,0.55)",
            }}
            aria-label="Play"
          >
            <svg width="22" height="22" viewBox="0 0 14 14" fill="currentColor" aria-hidden className="ml-0.5">
              <path d="M3 1.5v11l9-5.5L3 1.5z" />
            </svg>
          </button>
        ) : null}

        {!video ? (
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="absolute bottom-3 right-3 z-20 flex h-8 w-8 items-center justify-center bg-white/10 text-white hover:bg-white/20"
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              {fullscreen ? <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" /> : <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />}
            </svg>
          </button>
        ) : null}

        {video ? (
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black via-black/80 to-transparent px-3 pb-3 pt-10">
            <div className="flex items-center gap-3">
              <div
                ref={trackRef}
                role="slider"
                aria-label="Seek"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration || 0)}
                aria-valuenow={Math.round(time)}
                tabIndex={0}
                className="coyail-sprocket relative h-3 flex-1 cursor-pointer"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  seekTo(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) seekTo(e.clientX);
                }}
              >
                <div className="absolute inset-y-0 left-0 bg-blue-400" style={{ width: `${progress}%` }} />
                <div
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 bg-white"
                  style={{ left: `calc(${progress}% - 7px)` }}
                />
              </div>
              <p className="hidden font-mono text-[10px] tabular-nums text-white/70 sm:block">
                {formatTime(time)} / {formatTime(duration)}
              </p>
              <button
                type="button"
                onClick={() => setMuted((value) => !value)}
                className="flex h-8 w-8 items-center justify-center bg-white/10 text-white hover:bg-white/20"
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted ? (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <path d="M23 9l-6 6M17 9l6 6" />
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <path d="M15.5 8.5a5 5 0 010 7" />
                    <path d="M18.5 6a8.5 8.5 0 010 12" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className="flex h-8 w-8 items-center justify-center bg-white/10 text-white hover:bg-white/20"
                aria-label={fullscreen ? "Exit full screen" : "Full screen"}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  {fullscreen ? (
                    <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" />
                  ) : (
                    <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
                  )}
                </svg>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
