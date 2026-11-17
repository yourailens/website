import Link from "next/link";
import type { ReactNode } from "react";
import { SpecPlate } from "@/components/cast-of-yail/CastPlayer";
import VideoStill from "@/components/cast-of-yail/VideoStill";
import { episodePath, type CoyailEpisode } from "@/data/cast-of-yail";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function isVideo(episode: CoyailEpisode) {
  if (!episode.media_url || episode.media_type === "image") return false;
  if (episode.media_type === "video") return true;
  return /\.(mp4|mov|webm|m4v|mkv)(\?|#|$)/i.test(episode.media_url);
}

export default function EpisodeRail({
  episodes,
  currentSlug,
  after,
}: {
  episodes: CoyailEpisode[];
  currentSlug?: string;
  after?: ReactNode;
}) {
  return (
    <div className="lg:flex lg:h-full lg:min-h-0 lg:flex-col">
      <p className="px-4 pb-1 pt-4 font-body text-[11px] tracking-[0.42em] text-sky-300">Episodes</p>
      <div className="px-3 py-3 lg:min-h-0 lg:flex-1 lg:overflow-x-hidden lg:overflow-y-auto lg:px-4 lg:pb-6">
        {episodes.length ? (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-4 lg:flex lg:flex-col lg:gap-2.5" aria-label="Episodes">
            {episodes.map((episode) => {
              const on = episode.slug === currentSlug;
              return (
                <li key={episode.id} className="min-w-0">
                  <Link href={episodePath(episode.slug)} className="group block" aria-current={on ? "page" : undefined}>
                    <span
                      className={`relative block overflow-hidden bg-black transition ${
                        on
                          ? "shadow-[0_0_0_1px_rgba(56,189,248,0.95),0_0_22px_rgba(37,99,235,0.45)]"
                          : "shadow-[0_0_0_1px_rgba(255,255,255,0.08)] group-hover:shadow-[0_0_0_1px_rgba(56,189,248,0.8),0_0_28px_rgba(37,99,235,0.45)]"
                      }`}
                      style={{ aspectRatio: "4 / 3" }}
                    >
                      {episode.poster_url || episode.media_type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={(episode.poster_url || episode.media_url) as string}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : isVideo(episode) && episode.media_url ? (
                        <VideoStill src={episode.media_url} className="pointer-events-none h-full w-full object-cover" />
                      ) : null}
                      {episode.kind === "spec_ad" ? (
                        <span className="absolute bottom-1.5 left-1.5 max-w-[calc(100%-0.75rem)]">
                          <SpecPlate brandName={episode.brand_name} brandLogo={episode.brand_logo_url} compact />
                        </span>
                      ) : (
                        <span className="absolute bottom-1.5 left-2 font-heading text-2xl leading-none text-white/90">
                          {pad(episode.episode_no)}
                        </span>
                      )}
                    </span>
                    <span className={`mt-1.5 block truncate text-sm ${on ? "text-white" : "text-white/75 group-hover:text-white"}`}>
                      {episode.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-sky-300/80">
                      {episode.kind === "spec_ad" ? "Spec ad" : `Episode ${pad(episode.episode_no)}`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-white/50">No episodes yet.</p>
        )}
        {after ? <div className="mt-6 lg:mt-0">{after}</div> : null}
      </div>
    </div>
  );
}
