import { headers } from "next/headers";
import Navbar from "@/components/Navbar";
import HomeTrustStrip from "@/components/home/HomeTrustStrip";
import IdentityFilm from "@/components/home/IdentityFilm";
import HomeBelowHero from "@/components/home/HomeBelowHero";
import HomeHero from "@/components/home/HomeHero";
import HomeSoundHero from "@/components/home/HomeSoundHero";
import HomeSummitTease from "@/components/home/HomeSummitTease";
import HomeRate from "@/components/home/HomeRate";
import HomeStudioStory from "@/components/home/HomeStudioStory";
import { SceneRail } from "@/components/home/LensChrome";
import { ottCutYoutubeId } from "@/data/ott-cuts";
import { getHomepageHeroSlots } from "@/lib/ott-cuts/load";

export const dynamic = "force-dynamic";

export default async function Home() {
  const heroes = await getHomepageHeroSlots();
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3002";
  const proto = requestHeaders.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");

  return (
    <div className="ott-home min-h-screen bg-black font-body text-white">
      <Navbar />
      <SceneRail />
      <IdentityFilm origin={`${proto}://${host}`} />
      <HomeTrustStrip />
      <HomeSoundHero
        lead={
          heroes[0]
            ? {
                title: heroes[0].caption,
                src:
                  !ottCutYoutubeId(heroes[0].media_url) && heroes[0].media_type === "video"
                    ? heroes[0].media_url
                    : null,
                poster: heroes[0].poster_url ?? (heroes[0].media_type === "image" ? heroes[0].media_url : null),
                youtubeId: ottCutYoutubeId(heroes[0].media_url),
              }
            : null
        }
      />
      {heroes.slice(1).map((hero) => {
        const youtubeId = ottCutYoutubeId(hero.media_url);
        return (
          <HomeBelowHero
            key={hero.id}
            title={hero.caption}
            src={!youtubeId && hero.media_type === "video" ? hero.media_url : null}
            poster={hero.poster_url ?? (hero.media_type === "image" ? hero.media_url : null)}
            youtubeId={youtubeId}
          />
        );
      })}
      {heroes[0] ? <HomeHero /> : null}
      <HomeSummitTease />
      <HomeStudioStory />
      <HomeRate />
    </div>
  );
}
