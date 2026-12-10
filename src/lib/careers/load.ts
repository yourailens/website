import { createServiceRoleClient } from "@/lib/supabase/admin";
import {
  DEFAULT_CAREERS_PAGE,
  type CareersBundle,
  type CareersPage,
  type CareersPoint,
  type CareersRole,
} from "@/data/careers";
import { BUILT_IN_ROLES } from "@/data/careers-roles";

type Db = ReturnType<typeof createServiceRoleClient>;

const MIGRATION_HINT = "Run supabase/migrations/112_careers.sql in the Supabase SQL editor, then save again.";

function missingTable(message: string) {
  return /does not exist|schema cache|could not find the table/i.test(message);
}

function dbError(message: string): Error {
  return new Error(missingTable(message) ? MIGRATION_HINT : message);
}

function fallbackBundle(): CareersBundle {
  return { ready: false, page: { ...DEFAULT_CAREERS_PAGE }, roles: withBuiltIns([]) };
}

/**
 * Built-in roles (src/data/careers-roles.ts) plus admin rows. An admin row with the same slug as a
 * built-in role replaces it, so admins can edit the built-in copy; other admin rows are added.
 */
function withBuiltIns(dbRoles: CareersRole[]): CareersRole[] {
  const bySlug = new Set(dbRoles.map((role) => role.slug));
  const merged = [...BUILT_IN_ROLES.filter((role) => !bySlug.has(role.slug)), ...dbRoles];
  return merged.sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title));
}

/* ---------- reading ---------- */

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function clip(value: unknown, max = 4000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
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

/** Apply links may be http(s) or mailto; anything else is dropped. */
function applyUrl(value: unknown): string {
  const trimmed = clip(value, 2000);
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
  return "";
}

function email(value: unknown): string {
  const trimmed = clip(value, 200);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : "";
}

/** jsonb [{title, body}] -> CareersPoint[]; drops blank or malformed entries. */
function points(value: unknown, max = 30): CareersPoint[] {
  if (!Array.isArray(value)) return [];
  const out: CareersPoint[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const title = clip(rec.title, 200);
    const body = clip(rec.body, 4000);
    if (!title && !body) continue;
    out.push({ title, body });
    if (out.length >= max) break;
  }
  return out;
}

/** jsonb string[] -> string[]; drops blanks. */
function strings(value: unknown, max = 30, len = 600): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => clip(item, len))
    .filter(Boolean)
    .slice(0, max);
}

function asNumber(value: unknown, fallback = 0) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n));
}

function mapPage(row: Record<string, unknown>): CareersPage {
  const d = DEFAULT_CAREERS_PAGE;
  return {
    eyebrow: text(row.eyebrow) || d.eyebrow,
    headline: text(row.headline) || d.headline,
    intro: text(row.intro) || d.intro,
    video_url: urlOrNull(row.video_url),
    video_poster_url: urlOrNull(row.video_poster_url),
    video_caption: text(row.video_caption),
    culture_title: text(row.culture_title) || d.culture_title,
    culture_body: text(row.culture_body),
    values: points(row.values),
    hiring_steps: points(row.hiring_steps),
    apply_email: email(row.apply_email) || d.apply_email,
    inclusion_note: text(row.inclusion_note) || d.inclusion_note,
  };
}

function mapRole(row: Record<string, unknown>): CareersRole {
  return {
    id: text(row.id),
    slug: text(row.slug),
    title: text(row.title),
    department: text(row.department),
    focus: text(row.focus),
    location: text(row.location),
    employment_type: text(row.employment_type),
    reports_to: text(row.reports_to),
    pay: text(row.pay),
    summary: text(row.summary),
    about: text(row.about),
    responsibilities: points(row.responsibilities),
    collaborators: strings(row.collaborators, 30, 200),
    you_own: text(row.you_own),
    you_flag: text(row.you_flag),
    looking_for: text(row.looking_for),
    ai_fit: text(row.ai_fit),
    success_measures: text(row.success_measures),
    first_30_days: strings(row.first_30_days),
    how_to_apply: text(row.how_to_apply),
    apply_url: applyUrl(row.apply_url),
    is_open: row.is_open !== false,
    published: row.published === true,
    sort_order: asNumber(row.sort_order),
  };
}

/** All page copy and every role (drafts included), ordered by sort_order then title. Never throws. */
export async function getCareers(): Promise<CareersBundle> {
  try {
    const db = createServiceRoleClient();
    const [pageQ, rolesQ] = await Promise.all([
      db.from("careers_page").select("*").eq("id", 1).maybeSingle(),
      db
        .from("careers_roles")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("title", { ascending: true }),
    ]);
    if (pageQ.error || rolesQ.error) return fallbackBundle();
    return {
      ready: true,
      page: pageQ.data ? mapPage(pageQ.data as Record<string, unknown>) : { ...DEFAULT_CAREERS_PAGE },
      roles: withBuiltIns(((rolesQ.data ?? []) as Record<string, unknown>[]).map(mapRole)),
    };
  } catch {
    return fallbackBundle();
  }
}

export function publishedCareers(bundle: CareersBundle): CareersBundle {
  return { ...bundle, roles: bundle.roles.filter((role) => role.published) };
}

/* ---------- writing ---------- */

function slugify(input: string) {
  const slug = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return (slug || "role").slice(0, 48).replace(/-+$/g, "") || "role";
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function uniqueSlug(db: Db, base: string, ignoreId?: string) {
  const root = slugify(base);
  let slug = root;
  for (let n = 2; n < 40; n += 1) {
    const { data, error } = await db.from("careers_roles").select("id").eq("slug", slug).maybeSingle();
    if (error) throw dbError(error.message);
    if (!data || (ignoreId && data.id === ignoreId)) return slug;
    slug = `${root}-${n}`;
  }
  return `${root}-${Date.now().toString().slice(-4)}`;
}

export async function saveCareersPage(input: Partial<CareersPage>): Promise<void> {
  const db = createServiceRoleClient();
  const d = DEFAULT_CAREERS_PAGE;
  const rawEmail = clip(input.apply_email, 200);
  const apply_email = email(rawEmail);
  if (rawEmail && !apply_email) throw new Error("Enter a valid application email");
  const row = {
    id: 1,
    eyebrow: clip(input.eyebrow, 80) || d.eyebrow,
    headline: clip(input.headline, 200) || d.headline,
    intro: clip(input.intro, 2000),
    video_url: urlOrNull(input.video_url),
    video_poster_url: urlOrNull(input.video_poster_url),
    video_caption: clip(input.video_caption, 400),
    culture_title: clip(input.culture_title, 160) || d.culture_title,
    culture_body: clip(input.culture_body, 12000),
    values: points(input.values),
    hiring_steps: points(input.hiring_steps),
    apply_email: apply_email || d.apply_email,
    inclusion_note: clip(input.inclusion_note, 2000),
  };
  const { error } = await db.from("careers_page").upsert(row);
  if (error) throw dbError(error.message);
}

export async function saveCareersRole(input: Partial<CareersRole>): Promise<CareersRole> {
  const db = createServiceRoleClient();
  const title = clip(input.title, 160);
  if (!title) throw new Error("Give the role a title");
  const id = typeof input.id === "string" && isUuid(input.id) ? input.id : "";
  const slug = await uniqueSlug(db, clip(input.slug, 80) || title, id || undefined);
  const row = {
    slug,
    title,
    department: clip(input.department, 120),
    focus: clip(input.focus, 120),
    location: clip(input.location, 120),
    employment_type: clip(input.employment_type, 80),
    reports_to: clip(input.reports_to, 160),
    pay: clip(input.pay, 160),
    summary: clip(input.summary, 600),
    about: clip(input.about, 12000),
    responsibilities: points(input.responsibilities),
    collaborators: strings(input.collaborators, 30, 200),
    you_own: clip(input.you_own, 8000),
    you_flag: clip(input.you_flag, 8000),
    looking_for: clip(input.looking_for, 8000),
    ai_fit: clip(input.ai_fit, 8000),
    success_measures: clip(input.success_measures, 8000),
    first_30_days: strings(input.first_30_days),
    how_to_apply: clip(input.how_to_apply, 4000),
    apply_url: applyUrl(input.apply_url),
    is_open: input.is_open !== false,
    published: input.published === true,
    sort_order: asNumber(input.sort_order),
  };
  const query = id
    ? db.from("careers_roles").update(row).eq("id", id).select("*").single()
    : db.from("careers_roles").insert(row).select("*").single();
  const { data, error } = await query;
  if (error) throw dbError(error.message);
  return mapRole(data as Record<string, unknown>);
}

export async function deleteCareersRole(id: string): Promise<void> {
  if (!isUuid(id)) {
    throw new Error("This role is built into the site code. Mark it Closed or Draft here, or remove it in src/data/careers-roles.ts.");
  }
  const db = createServiceRoleClient();
  const { error } = await db.from("careers_roles").delete().eq("id", id);
  if (error) throw dbError(error.message);
}

export async function reorderCareersRoles(ids: string[]): Promise<void> {
  const clean = ids.filter((id) => typeof id === "string" && isUuid(id));
  if (!clean.length) return;
  const db = createServiceRoleClient();
  const results = await Promise.all(
    clean.map((id, index) => db.from("careers_roles").update({ sort_order: index }).eq("id", id))
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw dbError(failed.error.message);
}
