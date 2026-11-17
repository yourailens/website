import { createServiceRoleClient } from "@/lib/supabase/admin";
import {
  SEED_PEOPLE,
  SEED_SHOW,
  type CastBundle,
  type CoyailEpisode,
  type CoyailEpisodeKind,
  type CoyailPerson,
  type CoyailShow,
} from "@/data/cast-of-yail";

function missingTable(message: string) {
  return /does not exist|schema cache|could not find the table/i.test(message);
}

function seedBundle(): CastBundle {
  return {
    ready: false,
    show: { ...SEED_SHOW },
    people: SEED_PEOPLE.map((person) => ({ ...person })),
    episodes: [],
  };
}

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function urlOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") || trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed.slice(0, 2000);
  }
  return null;
}

function inferMedia(url: string | null, value: unknown): "video" | "image" | null {
  if (!url) return null;
  if (value === "video" || value === "image") return value;
  if (/\.(mp4|mov|webm|m4v|mkv)(\?|#|$)/i.test(url)) return "video";
  return "image";
}

function mapShow(row: Record<string, unknown>): CoyailShow {
  return {
    title: text(row.title, SEED_SHOW.title) || SEED_SHOW.title,
    tagline: text(row.tagline),
    logline: text(row.logline),
    setting: text(row.setting),
    backstory: text(row.backstory),
    plot: text(row.plot),
    logo_url: urlOrNull(row.logo_url) || SEED_SHOW.logo_url,
  };
}

function mapPerson(row: Record<string, unknown>): CoyailPerson {
  return {
    id: text(row.id),
    slug: text(row.slug),
    name: text(row.name),
    epithet: text(row.epithet),
    wound_title: text(row.wound_title),
    connection: text(row.connection),
    hurts: text(row.hurts),
    pattern: text(row.pattern),
    loves: text(row.loves),
    growth: text(row.growth),
    revealing_moment: text(row.revealing_moment),
    portrait_url: urlOrNull(row.portrait_url),
    sort_order: Number(row.sort_order) || 0,
    published: row.published !== false,
  };
}

function mapEpisode(row: Record<string, unknown>): CoyailEpisode {
  const media_url = urlOrNull(row.media_url);
  const kind: CoyailEpisodeKind = row.kind === "spec_ad" ? "spec_ad" : "episode";
  return {
    id: text(row.id),
    slug: text(row.slug),
    title: text(row.title),
    synopsis: text(row.synopsis),
    episode_no: Number(row.episode_no) || 0,
    kind,
    brand_name: text(row.brand_name),
    brand_logo_url: urlOrNull(row.brand_logo_url),
    media_url,
    poster_url: urlOrNull(row.poster_url),
    media_type: inferMedia(media_url, row.media_type),
    sort_order: Number(row.sort_order) || 0,
    published: row.published === true,
  };
}

export async function getCastOfYail(): Promise<CastBundle> {
  let db: ReturnType<typeof createServiceRoleClient>;
  try {
    db = createServiceRoleClient();
  } catch {
    return seedBundle();
  }

  const showQ = await db.from("coyail_show").select("*").eq("id", 1).maybeSingle();
  if (showQ.error) {
    if (missingTable(showQ.error.message)) return seedBundle();
    return seedBundle();
  }

  const [peopleQ, episodeQ] = await Promise.all([
    db.from("coyail_people").select("*").order("sort_order", { ascending: true }).order("name", { ascending: true }),
    db.from("coyail_episodes").select("*").order("episode_no", { ascending: true }).order("sort_order", { ascending: true }),
  ]);

  if (peopleQ.error && missingTable(peopleQ.error.message)) return seedBundle();
  if (episodeQ.error && missingTable(episodeQ.error.message)) return seedBundle();
  if (peopleQ.error || episodeQ.error) return seedBundle();

  return {
    ready: true,
    show: showQ.data ? mapShow(showQ.data as Record<string, unknown>) : { ...SEED_SHOW },
    people: ((peopleQ.data ?? []) as Record<string, unknown>[]).map(mapPerson),
    episodes: ((episodeQ.data ?? []) as Record<string, unknown>[]).map(mapEpisode),
  };
}

export function publishedCast(bundle: CastBundle): CastBundle {
  if (!bundle.ready) return bundle;
  return {
    ...bundle,
    people: bundle.people.filter((person) => person.published),
    episodes: bundle.episodes.filter((episode) => episode.published),
  };
}

function clip(value: unknown, max = 4000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function asNumber(value: unknown, fallback = 0) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n));
}

function slugify(input: string) {
  const slug = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return (slug || "item").slice(0, 48);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function uniqueSlug(
  db: ReturnType<typeof createServiceRoleClient>,
  table: "coyail_people" | "coyail_episodes",
  base: string,
  ignoreId?: string
) {
  let slug = slugify(base);
  for (let n = 2; n < 40; n += 1) {
    const { data, error } = await db.from(table).select("id").eq("slug", slug).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data || (ignoreId && data.id === ignoreId)) return slug;
    slug = `${slugify(base)}-${n}`.slice(0, 60);
  }
  return `${slugify(base)}-${Date.now().toString().slice(-4)}`;
}

export async function saveCoyailShow(input: Partial<CoyailShow>) {
  const db = createServiceRoleClient();
  const title = clip(input.title, 160);
  if (!title) throw new Error("The show needs a title");
  const row = {
    id: 1,
    title,
    tagline: clip(input.tagline, 240),
    logline: clip(input.logline, 600),
    setting: clip(input.setting, 80),
    backstory: clip(input.backstory, 12000),
    plot: clip(input.plot, 12000),
    logo_url: urlOrNull(input.logo_url) || SEED_SHOW.logo_url,
  };
  const { error } = await db.from("coyail_show").upsert(row);
  if (error) {
    if (missingTable(error.message)) {
      throw new Error("Run supabase/migrations/110_cast_of_yail.sql in the Supabase SQL editor, then save again.");
    }
    throw new Error(error.message);
  }
}

export async function saveCoyailPerson(input: Partial<CoyailPerson>) {
  const db = createServiceRoleClient();
  const name = clip(input.name, 80);
  if (!name) throw new Error("Name the character");
  const id = typeof input.id === "string" && isUuid(input.id) ? input.id : "";
  const slug = await uniqueSlug(db, "coyail_people", clip(input.slug, 80) || name, id || undefined);
  const row = {
    slug,
    name,
    epithet: clip(input.epithet, 400),
    wound_title: clip(input.wound_title, 240),
    connection: clip(input.connection, 12000),
    hurts: clip(input.hurts, 8000),
    pattern: clip(input.pattern, 8000),
    loves: clip(input.loves, 8000),
    growth: clip(input.growth, 8000),
    revealing_moment: clip(input.revealing_moment, 8000),
    portrait_url: urlOrNull(input.portrait_url),
    sort_order: asNumber(input.sort_order),
    published: input.published !== false,
  };
  const query = id
    ? db.from("coyail_people").update(row).eq("id", id).select("*").single()
    : db.from("coyail_people").insert(row).select("*").single();
  const { data, error } = await query;
  if (error) {
    if (missingTable(error.message)) {
      throw new Error("Run supabase/migrations/110_cast_of_yail.sql in the Supabase SQL editor, then save again.");
    }
    throw new Error(error.message);
  }
  return mapPerson(data as Record<string, unknown>);
}

export async function deleteCoyailPerson(id: string) {
  if (!isUuid(id)) throw new Error("That character is not in the database yet");
  const db = createServiceRoleClient();
  const { error } = await db.from("coyail_people").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function saveCoyailEpisode(input: Partial<CoyailEpisode>) {
  const db = createServiceRoleClient();
  const title = clip(input.title, 160);
  if (!title) throw new Error("Name the episode");
  const id = typeof input.id === "string" && isUuid(input.id) ? input.id : "";
  const slug = await uniqueSlug(db, "coyail_episodes", clip(input.slug, 80) || title, id || undefined);
  const media_url = urlOrNull(input.media_url);
  const kind: CoyailEpisodeKind = input.kind === "spec_ad" ? "spec_ad" : "episode";
  const row = {
    slug,
    title,
    synopsis: clip(input.synopsis, 8000),
    episode_no: asNumber(input.episode_no, 1) || 1,
    kind,
    brand_name: kind === "spec_ad" ? clip(input.brand_name, 120) : "",
    brand_logo_url: kind === "spec_ad" ? urlOrNull(input.brand_logo_url) : null,
    media_url,
    poster_url: urlOrNull(input.poster_url),
    media_type: inferMedia(media_url, input.media_type),
    sort_order: asNumber(input.sort_order),
    published: input.published === true,
  };
  const query = id
    ? db.from("coyail_episodes").update(row).eq("id", id).select("*").single()
    : db.from("coyail_episodes").insert(row).select("*").single();
  const { data, error } = await query;
  if (error) {
    if (missingTable(error.message)) {
      throw new Error("Run supabase/migrations/110_cast_of_yail.sql in the Supabase SQL editor, then save again.");
    }
    throw new Error(error.message);
  }
  return mapEpisode(data as Record<string, unknown>);
}

export async function deleteCoyailEpisode(id: string) {
  if (!isUuid(id)) throw new Error("That episode is not in the database yet");
  const db = createServiceRoleClient();
  const { error } = await db.from("coyail_episodes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
