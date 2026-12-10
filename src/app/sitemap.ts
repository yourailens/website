import type { MetadataRoute } from "next";
import { getGalleryFilms, getGalleryImages } from "@/lib/gallery/load";
import { galleryRouteId } from "@/lib/gallery/route-id";
import { getPublishedTeamMembers } from "@/lib/team/load";
import { getPublishedVaultAvatars, getPublishedVaultEntries } from "@/lib/yail-vault/load";
import { HOME_WATCH_TITLES } from "@/data/home-watch";
import { getCastOfYail, publishedCast } from "@/lib/cast-of-yail/load";
import { getCareers, publishedCareers } from "@/lib/careers/load";
import { CAREERS_HOME, rolePath } from "@/data/careers";

function siteOrigin(): string {
  return (process.env.PUBLIC_SITE_URL?.trim() || "https://yourailens.studio").replace(/\/+$/, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteOrigin();

  const staticUrls: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: new Date() },
    { url: `${base}/images`, lastModified: new Date() },
    { url: `${base}/films`, lastModified: new Date() },
    { url: `${base}/vault`, lastModified: new Date() },
    { url: `${base}/ai-verse`, lastModified: new Date() },
    { url: `${base}/ai-filmmaking`, lastModified: new Date() },
    { url: `${base}/ai-ads`, lastModified: new Date() },
    { url: `${base}/the-cast-of-yail`, lastModified: new Date() },
    { url: `${base}/the-cast-of-yail/episodes`, lastModified: new Date() },
    { url: `${base}/the-cast-of-yail/cast`, lastModified: new Date() },
    { url: `${base}/team`, lastModified: new Date() },
    { url: `${base}${CAREERS_HOME}`, lastModified: new Date() },
    { url: `${base}/events`, lastModified: new Date() },
    { url: `${base}/events/ai-creator-workshop`, lastModified: new Date() },
    { url: `${base}/events/ai-creator-workshop/day-1`, lastModified: new Date() },
    { url: `${base}/events/ai-creator-workshop/day-2`, lastModified: new Date() },
    { url: `${base}/contact`, lastModified: new Date() },
    ...HOME_WATCH_TITLES.map((t) => ({
      url: `${base}/watch/${t.slug}`,
      lastModified: new Date(),
    })),
    { url: `${base}/instagram`, lastModified: new Date() },
    { url: `${base}/youtube`, lastModified: new Date() },
  ];

  try {
    const [images, films, team, vault, vaultAvatars] = await Promise.all([
      getGalleryImages(),
      getGalleryFilms(),
      getPublishedTeamMembers(),
      getPublishedVaultEntries(),
      getPublishedVaultAvatars(),
    ]);

    const imageUrls: MetadataRoute.Sitemap = images.map((img, i) => ({
      url: `${base}/images/${encodeURIComponent(galleryRouteId(img, i))}`,
      lastModified: new Date(),
    }));

    const filmUrls: MetadataRoute.Sitemap = films.map((film, i) => ({
      url: `${base}/films/${encodeURIComponent(galleryRouteId(film, i))}`,
      lastModified: new Date(),
    }));

    const teamUrls: MetadataRoute.Sitemap = team.map((m) => ({
      url: `${base}/team/${encodeURIComponent(m.slug)}`,
      lastModified: new Date(m.updated_at),
    }));

    const vaultUrls: MetadataRoute.Sitemap = vault.map((entry) => ({
      url: `${base}/vault/${encodeURIComponent(entry.slug)}`,
      lastModified: new Date(entry.updated_at),
    }));

    const vaultAvatarUrls: MetadataRoute.Sitemap = vaultAvatars.map((avatar) => ({
      url: `${base}/vault/avatars/${encodeURIComponent(avatar.slug)}`,
      lastModified: new Date(avatar.updated_at),
    }));

    const cast = publishedCast(await getCastOfYail());
    const episodeUrls: MetadataRoute.Sitemap = cast.episodes
      .filter((episode) => episode.slug)
      .map((episode) => ({
        url: `${base}/the-cast-of-yail/episodes/${encodeURIComponent(episode.slug)}`,
        lastModified: new Date(),
      }));

    const careers = publishedCareers(await getCareers());
    const roleUrls: MetadataRoute.Sitemap = careers.roles
      .filter((role) => role.slug)
      .map((role) => ({
        url: `${base}${rolePath(encodeURIComponent(role.slug))}`,
        lastModified: new Date(),
      }));

    return [
      ...staticUrls,
      ...imageUrls,
      ...filmUrls,
      ...teamUrls,
      ...vaultUrls,
      ...vaultAvatarUrls,
      ...episodeUrls,
      ...roleUrls,
    ];
  } catch {
    return staticUrls;
  }
}
