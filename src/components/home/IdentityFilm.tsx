"use client";

import { useEffect, useRef, useState } from "react";

const VIDEO_ID = "NCsjEOPf10s";

type PlayerInfo = {
  playerState?: number;
  muted?: boolean;
  currentTime?: number;
  duration?: number;
};

type PlayerMessage = {
  event?: string;
  info?: PlayerInfo;
};

function readMessage(data: unknown): PlayerMessage | null {
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as PlayerMessage;
    } catch {
      return null;
    }
  }
  if (data && typeof data === "object") return data as PlayerMessage;
  return null;
}

export default function IdentityFilm({ origin }: { origin: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const userPaused = useRef(false);
  const dragging = useRef(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const src = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&mute=1&controls=0&fs=0&rel=0&modestbranding=1&playsinline=1&disablekb=1&iv_load_policy=3&cc_load_policy=0&enablejsapi=1&origin=${encodeURIComponent(origin)}`;

  const command = (func: string, args: unknown[] = []) => {
    frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
  };

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let triedSound = false;
    let sawPlay = false;
    let recovered = false;

    const killCaptions = () => {
      command("loadModule", ["captions"]);
      command("setOption", ["captions", "track", { languageCode: "" }]);
      command("unloadModule", ["captions"]);
      command("unloadModule", ["cc"]);
    };

    const listen = () => {
      frame.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "yail-identity-film" }), "*");
    };
    listen();
    const hello = window.setInterval(listen, 250);

    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      const message = readMessage(event.data);
      const info = message?.info;
      if (!info) return;
      window.clearInterval(hello);
      if (typeof info.duration === "number" && info.duration > 0) setDuration(info.duration);
      if (typeof info.currentTime === "number" && !dragging.current) setTime(info.currentTime);
      if (info.playerState === 1) setPlaying(true);
      else if (info.playerState === 2) setPlaying(false);
      if (info.playerState === 1) sawPlay = true;
      if (!triedSound && info.playerState === 1) {
        triedSound = true;
        command("unMute");
        command("setVolume", [100]);
        return;
      }
      if (!triedSound) return;
      if (userPaused.current) return;
      if (info.playerState === 2 || info.playerState === -1 || info.playerState === 5) {
        if (recovered) return;
        recovered = true;
        command("mute");
        command("playVideo");
        setSoundBlocked(true);
        return;
      }
      if (info.playerState === 1 && info.muted === false) setSoundBlocked(false);
      else if (info.playerState === 1 && info.muted === true) setSoundBlocked(true);
    };

    window.addEventListener("message", onMessage);
    const captions = window.setInterval(killCaptions, 700);
    const fallback = window.setTimeout(() => {
      if (!sawPlay) {
        command("mute");
        command("playVideo");
        setSoundBlocked(true);
        return;
      }
      if (!triedSound) setSoundBlocked(true);
    }, 1800);

    return () => {
      window.clearInterval(hello);
      window.clearInterval(captions);
      window.clearTimeout(fallback);
      window.removeEventListener("message", onMessage);
    };
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (document.fullscreenElement === stage) void document.exitFullscreen();
    else void stage.requestFullscreen();
  };

  const hearIt = () => {
    userPaused.current = false;
    command("unMute");
    command("setVolume", [100]);
    command("playVideo");
    setSoundBlocked(false);
  };

  const toggle = () => {
    if (playing) {
      userPaused.current = true;
      command("pauseVideo");
      setPlaying(false);
      return;
    }
    userPaused.current = false;
    command("playVideo");
    setPlaying(true);
  };

  const seek = (next: number) => {
    setTime(next);
    command("seekTo", [next, true]);
  };

  const progress = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;

  return (
    <section id="identity-film" aria-label="YourAILens Studios film" className="relative bg-black px-5 pb-8 pt-24 sm:px-8 sm:pb-12 sm:pt-28 lg:px-12">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-12">
        <div className="relative min-w-0 py-2 sm:overflow-hidden">
          <p aria-hidden className="pointer-events-none absolute bottom-0 right-0 select-none whitespace-nowrap font-heading text-[34vw] leading-none text-white/10 sm:-right-6 sm:bottom-auto sm:top-10 sm:text-[clamp(9rem,18vw,15rem)]">
            YAIL
          </p>
          <div className="relative max-w-xl">
            <p className="font-body text-sm font-light tracking-wide text-white/40">YourAILens</p>
            <h2 className="mt-4 font-heading font-light leading-[0.82] tracking-[0.02em] text-white">
              <span className="block text-[clamp(4.2rem,9vw,7.2rem)]">
                <span className="font-body text-[0.38em] text-blue-300">AI</span> ads.
              </span>
              <span className="mt-1 block text-[clamp(4.2rem,9vw,7.2rem)]">
                <span className="font-body text-[0.38em] text-blue-300">AI</span> films.
              </span>
            </h2>
            <div className="mt-6 grid max-w-lg grid-cols-2 items-start gap-x-8">
              <p className="font-body text-[clamp(1.15rem,1.8vw,1.4rem)] font-light leading-snug text-white/75">Made to be repeated.</p>
              <p className="pt-8 text-right font-body text-[clamp(1.15rem,1.8vw,1.4rem)] font-light leading-snug text-white/50">Made to be stayed with.</p>
            </div>
          </div>
        </div>

        <div className="relative">
        <span className="pointer-events-none absolute -left-2 -top-2 z-10 h-4 w-4 border-l border-t border-blue-400" aria-hidden />
        <span className="pointer-events-none absolute -right-2 -top-2 z-10 h-4 w-4 border-r border-t border-blue-400" aria-hidden />
        <span className="pointer-events-none absolute -bottom-2 -left-2 z-10 h-4 w-4 border-b border-l border-blue-400" aria-hidden />
        <span className="pointer-events-none absolute -bottom-2 -right-2 z-10 h-4 w-4 border-b border-r border-blue-400" aria-hidden />

        <div
          ref={stageRef}
          className={`overflow-hidden rounded-2xl border border-white/15 bg-black shadow-[0_0_0_1px_rgba(96,165,250,0.28),0_40px_90px_-48px_rgba(37,99,235,0.55)] sm:rounded-3xl ${
            fullscreen ? "flex h-screen w-screen flex-col rounded-none border-0" : ""
          }`}
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-white/10 bg-zinc-950 px-3 py-2.5 sm:px-4">
            <p className="font-body text-sm font-light text-white/70">YourAILens Studios</p>
            <div className="flex flex-wrap items-center gap-2">
              {soundBlocked ? (
                <button
                  type="button"
                  onClick={hearIt}
                  className="border border-white/20 px-3 py-1.5 text-[11px] font-medium text-white transition hover:border-blue-400 hover:text-blue-300"
                >
                  Hear it
                </button>
              ) : null}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-1.5 text-[11px] font-medium text-white transition hover:border-blue-400 hover:text-blue-300"
              >
                {fullscreen ? (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
                    <path d="M6 2v4H2M10 2v4h4M14 10h-4v4M2 10h4v4" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
                    <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                )}
                {fullscreen ? "Exit" : "Full screen"}
              </button>
              <button
                type="button"
                aria-pressed={controlsOpen}
                onClick={() => setControlsOpen((open) => !open)}
                className="flex shrink-0 items-center gap-2 border border-white/20 py-1 pl-1 pr-3 text-[11px] font-medium text-white"
              >
                <span className={`relative h-5 w-9 rounded-full transition ${controlsOpen ? "bg-blue-400" : "bg-white/25"}`}>
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${controlsOpen ? "left-4" : "left-0.5"}`} />
                </span>
                {controlsOpen ? "Hide controls" : "Show controls"}
              </button>
            </div>
          </div>
          <div className={fullscreen ? "flex min-h-0 flex-1 items-center justify-center" : ""}>
          <div className={`relative overflow-hidden ${fullscreen ? "aspect-video h-full max-h-full w-auto max-w-full" : "aspect-video w-full"}`}>
            <iframe
              ref={frameRef}
              id="yail-identity-film"
              src={src}
              title="YourAILens Studios film"
              allow="autoplay; encrypted-media"
              className="pointer-events-none absolute left-0 w-full"
              style={{ top: "-14%", height: "128%" }}
            />
            <div className="absolute inset-0 z-10" onClick={toggle} />
            {controlsOpen ? (
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pause" : "Play"}
                className="absolute left-1/2 top-1/2 z-30 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black text-white"
              >
                {playing ? (
                  <svg viewBox="0 0 12 14" className="h-4 w-3.5" aria-hidden>
                    <path fill="currentColor" d="M1 0h3.2v14H1zM7.8 0H11v14H7.8z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 12 14" className="ml-0.5 h-4 w-3.5" aria-hidden>
                    <path fill="currentColor" d="M0 0l12 7L0 14z" />
                  </svg>
                )}
              </button>
            ) : null}
            {controlsOpen ? (
            <div className="absolute inset-x-4 bottom-3.5 z-30 flex items-center">
              <label className="relative h-6 min-w-0 flex-1 cursor-pointer">
                  <span className="sr-only">Seek</span>
                  <span className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-blue-400/25" />
                  <span className="pointer-events-none absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-blue-400" style={{ width: `${progress}%` }} />
                  <span
                    className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-white bg-blue-400 shadow-[0_0_0_4px_rgba(96,165,250,0.28)]"
                    style={{ left: `calc(${progress}% - 8px)` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={duration || 0}
                    step={0.1}
                    value={duration > 0 ? Math.min(time, duration) : 0}
                    aria-label="Seek"
                    disabled={duration <= 0}
                    onPointerDown={() => {
                      dragging.current = true;
                    }}
                    onPointerUp={() => {
                      dragging.current = false;
                    }}
                    onChange={(event) => seek(Number(event.target.value))}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </label>
            </div>
            ) : null}
          </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
