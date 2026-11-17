import type { Metadata } from "next";
import Link from "next/link";
import CastGlow from "@/components/cast-of-yail/CastGlow";
import CastPlayer from "@/components/cast-of-yail/CastPlayer";
import CastShell from "@/components/cast-of-yail/CastShell";
import EpisodeRail from "@/components/cast-of-yail/EpisodeRail";
import WatchStage from "@/components/cast-of-yail/WatchStage";
import { episodePath } from "@/data/cast-of-yail";
import { getCastOfYail, publishedCast } from "@/lib/cast-of-yail/load";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Episodes · The Cast of YAIL",
  description: "Episodes and spec ads from The Cast of YAIL, an AI sitcom set in Bangalore.",
};

export default async function CastEpisodesPage() {
  const bundle = publishedCast(await getCastOfYail());
  const feature = bundle.episodes.find((episode) => episode.media_url) ?? bundle.episodes[0] ?? null;

  return (
    <CastShell
      show={bundle.show}
      active="episodes"
      gallery={<EpisodeRail episodes={bundle.episodes} currentSlug={feature?.slug} />}
    >
      <WatchStage
        kicker="Series"
        title={
          <span className="bg-gradient-to-r from-white via-sky-200 to-blue-400 bg-clip-text text-transparent">
            AI Sitcom
          </span>
        }
        detail={feature ? `Based in Bangalore · ${feature.title}` : "Based in Bangalore"}
        action={
          feature ? (
            <Link
              href={episodePath(feature.slug)}
              className="text-xs text-sky-300 underline decoration-sky-400/40 underline-offset-4 hover:text-white"
            >
              Open
            </Link>
          ) : null
        }
      >
        <CastGlow>
          <CastPlayer
            src={feature?.media_url}
            poster={feature?.poster_url}
            title={feature?.title || bundle.show.title}
            kind={feature?.kind}
            brandName={feature?.brand_name}
            brandLogo={feature?.brand_logo_url}
            mediaType={feature?.media_type}
          />
        </CastGlow>
      </WatchStage>
    </CastShell>
  );
}
