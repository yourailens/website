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
  title: "The Cast of YAIL | YourAILens Studios",
  description:
    "An AI sitcom set in Bangalore. Six people, one floor, and the evenings that get slightly out of hand.",
  openGraph: {
    title: "The Cast of YAIL",
    description: "An AI sitcom set in Bangalore.",
    url: "/the-cast-of-yail",
  },
};

export default async function CastOfYailPage() {
  const bundle = publishedCast(await getCastOfYail());
  const feature = bundle.episodes.find((episode) => episode.media_url) ?? bundle.episodes[0] ?? null;

  return (
    <CastShell
      show={bundle.show}
      active="show"
      gallery={
        <EpisodeRail
          episodes={bundle.episodes}
          currentSlug={feature?.slug}
          after={
            <>
              <section className="mt-8 border-t border-white/10 pt-5">
                <h2 className="font-heading text-2xl leading-none text-white">Backstory</h2>
                <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-white/65">{bundle.show.backstory}</p>
              </section>
              <section className="mt-6 border-t border-white/10 pt-5">
                <h2 className="font-heading text-2xl leading-none text-white">The plot</h2>
                <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-white/65">{bundle.show.plot}</p>
              </section>
            </>
          }
        />
      }
    >
      <WatchStage
        kicker="Series"
        title={
          <span className="bg-gradient-to-r from-white via-sky-200 to-blue-400 bg-clip-text text-transparent">
            AI Sitcom
          </span>
        }
        detail="Based in Bangalore"
        action={
          feature ? (
            <Link
              href={episodePath(feature.slug)}
              className="text-xs text-sky-300 underline decoration-sky-400/40 underline-offset-4 hover:text-white"
            >
              {feature.title}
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
