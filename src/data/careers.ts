// Careers: shared contract for the public pages, the admin desk and the data layer.
// Content lives in Supabase (supabase/migrations/112_careers.sql) and is edited at /admin/careers.
// Built-in roles live in src/data/careers-roles.ts; admin rows with the same slug replace them, and admins can add more.

export const CAREERS_HOME = "/careers";
export const CAREERS_ADMIN = "/admin/careers";

export function rolePath(slug: string) {
  return `${CAREERS_HOME}/${slug}`;
}

/** A titled paragraph: used for values, hiring steps and role responsibilities. */
export type CareersPoint = {
  title: string;
  body: string;
};

/** Singleton page copy (careers_page, id = 1). */
export type CareersPage = {
  eyebrow: string;
  headline: string;
  intro: string;
  /** Hero film. Public S3 URL, or null to hide the player. */
  video_url: string | null;
  /** Still frame shown before the film plays. */
  video_poster_url: string | null;
  video_caption: string;
  culture_title: string;
  culture_body: string;
  values: CareersPoint[];
  hiring_steps: CareersPoint[];
  /** Fallback address for applications when a role has no apply_url. */
  apply_email: string;
  inclusion_note: string;
};

/** One opening (careers_roles). */
export type CareersRole = {
  id: string;
  slug: string;
  title: string;
  /** Broad track, e.g. "Filmmaking / Craft" or "Business / Commercial". Used to group and filter. */
  department: string;
  /** Narrower area, e.g. "Post-production". */
  focus: string;
  location: string;
  employment_type: string;
  reports_to: string;
  /** Free text, e.g. "Up to INR 50,000 / month". Empty hides it. */
  pay: string;
  /** One-sentence mission shown on the card. */
  summary: string;
  /** About the role, a paragraph or two. */
  about: string;
  responsibilities: CareersPoint[];
  collaborators: string[];
  you_own: string;
  you_flag: string;
  looking_for: string;
  ai_fit: string;
  success_measures: string;
  first_30_days: string[];
  how_to_apply: string;
  /** External form (Google Form etc). Empty: fall back to mailto apply_email. */
  apply_url: string;
  /** Accepting applications. A published but closed role shows as "Applications closed". */
  is_open: boolean;
  published: boolean;
  sort_order: number;
};

export type CareersBundle = {
  /** false when the tables are missing (migration not run) or the DB is unreachable. */
  ready: boolean;
  page: CareersPage;
  roles: CareersRole[];
};

/** Neutral defaults used before the admin saves anything. Generic, not company-document text. */
export const DEFAULT_CAREERS_PAGE: CareersPage = {
  eyebrow: "Careers",
  headline: "Make films with us.",
  intro: "We are a small studio making AI-native films for brands. If you care about craft, clear thinking and finishing what you start, we would like to hear from you.",
  video_url: null,
  video_poster_url: null,
  video_caption: "",
  culture_title: "How we work",
  culture_body: "",
  values: [],
  hiring_steps: [],
  apply_email: "yourailensstudios@gmail.com",
  inclusion_note: "We welcome applicants of every background. We judge your work and reasoning, not your equipment, appearance or accent.",
};

export function emptyRole(): CareersRole {
  return {
    id: "",
    slug: "",
    title: "",
    department: "",
    focus: "",
    location: "Bengaluru, India",
    employment_type: "Full-time",
    reports_to: "",
    pay: "",
    summary: "",
    about: "",
    responsibilities: [],
    collaborators: [],
    you_own: "",
    you_flag: "",
    looking_for: "",
    ai_fit: "",
    success_measures: "",
    first_30_days: [],
    how_to_apply: "",
    apply_url: "",
    is_open: true,
    published: false,
    sort_order: 0,
  };
}

/** Where the Apply button points. */
export function applyHref(role: Pick<CareersRole, "apply_url" | "title">, page: Pick<CareersPage, "apply_email">) {
  if (role.apply_url.trim()) return role.apply_url.trim();
  const subject = encodeURIComponent(`Application: ${role.title}`);
  return `mailto:${page.apply_email}?subject=${subject}`;
}

/*
 * Data layer contract: src/lib/careers/load.ts (server only, service-role client)
 *
 *   getCareers(): Promise<CareersBundle>                 // all rows, ordered by sort_order then title; never throws (falls back to defaults, ready:false)
 *   publishedCareers(b: CareersBundle): CareersBundle    // roles filtered to published
 *   saveCareersPage(input: Partial<CareersPage>): Promise<void>
 *   saveCareersRole(input: Partial<CareersRole>): Promise<CareersRole>   // insert when id empty, else update; slug from title, unique
 *   deleteCareersRole(id: string): Promise<void>
 *   reorderCareersRoles(ids: string[]): Promise<void>    // sort_order = index
 *
 * Admin API: /api/admin/careers (requireAdmin)
 *   GET  -> CareersBundle
 *   POST { op: "save-page", page } | { op: "save-role", role } | { op: "delete-role", id } | { op: "reorder-roles", ids }
 *        -> CareersBundle & { focusId?: string }   (errors: { error } with 4xx/5xx)
 *   Revalidates /careers and /careers/[slug].
 *
 * Upload: POST /api/admin/careers/upload/presign { filename, contentType, kind: "video" | "poster" }
 *   -> { uploadUrl, publicUrl, contentType }   then the client PUTs the file to uploadUrl (S3 folder careers/ and careers/posters/).
 */
