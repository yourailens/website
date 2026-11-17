import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CastGlow from "@/components/cast-of-yail/CastGlow";
import CastPlayer from "@/components/cast-of-yail/CastPlayer";
import CastShell from "@/components/cast-of-yail/CastShell";
import CopyLink from "@/components/cast-of-yail/CopyLink";
import EpisodeRail from "@/components/cast-of-yail/EpisodeRail";
import WatchStage from "@/components/cast-of-yail/WatchStage";
import { episodePath } from "@/data/cast-of-yail";
import { getCastOfYail, publishedCast } from "@/lib/cast-of-yail/load";
import { canonicalPublicUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const bundle = publishedCast(await getCastOfYail());
  const episode = bundle.episodes.find((item) => item.slug === slug);
  if (!episode) return { title: "Episode · The Cast of YAIL" };

  const title = `${episode.title} · The Cast of YAIL`;
  const description =
    episode.synopsis ||
    (episode.kind === "spec_ad"
      ? `A spec ad from The Cast of YAIL${episode.brand_name ? ` with ${episode.brand_name}` : ""}.`
      : `Episode ${pad(episode.episode_no)} of The Cast of YAIL, an AI sitcom set in Bangalore.`);
  const pageUrl = canonicalPublicUrl(episodePath(episode.slug));
  const image = episode.poster_url || (episode.media_type === "image" ? episode.media_url : null);

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: "YourAILens Studios",
      type: episode.media_type === "video" ? "video.other" : "website",
      ...(image ? { images: [{ url: image, alt: episode.title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function CastEpisodePage({ params }: Props) {
  const { slug } = await params;
  const bundle = publishedCast(await getCastOfYail());
  const episode = bundle.episodes.find((item) => item.slug === slug);
  if (!episode) notFound();

  const kicker =
    episode.kind === "spec_ad"
      ? episode.brand_name
        ? `Spec ad · ${episode.brand_name}`
        : "Spec ad"
      : `Episode ${pad(episode.episode_no)}`;

  return (
    <CastShell
      show={bundle.show}
      active="episodes"
      gallery={<EpisodeRail episodes={bundle.episodes} currentSlug={episode.slug} />}
    >
      <WatchStage kicker={kicker} title={episode.title} detail={episode.synopsis} action={<CopyLink path={episodePath(episode.slug)} />}>
        <CastGlow>
          <CastPlayer
            src={episode.media_url}
            poster={episode.poster_url}
            title={episode.title}
            kind={episode.kind}
            brandName={episode.brand_name}
            brandLogo={episode.brand_logo_url}
            mediaType={episode.media_type}
          />
        </CastGlow>
      </WatchStage>
    </CastShell>
  );
}
