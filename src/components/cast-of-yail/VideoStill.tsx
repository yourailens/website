"use client";

function frameSrc(src: string) {
  if (/#t=/.test(src)) return src;
  return `${src}#t=1`;
}

/** A paused frame from the episode, used when no poster has been uploaded. */
export default function VideoStill({ src, className }: { src: string; className?: string }) {
  return (
    <video
      src={frameSrc(src)}
      muted
      playsInline
      preload="metadata"
      tabIndex={-1}
      aria-hidden
      className={className}
      onLoadedData={(e) => {
        const video = e.currentTarget;
        if (video.currentTime < 0.15 && Number.isFinite(video.duration) && video.duration > 0.5) {
          video.currentTime = Math.min(1, video.duration * 0.2);
        }
      }}
    />
  );
}
