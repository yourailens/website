// Careers: shared types and page copy. Roles live in src/data/careers-roles.ts.

export const CAREERS_HOME = "/careers";

export function rolePath(slug: string) {
  return `${CAREERS_HOME}/${slug}`;
}

/** A titled paragraph: used for values, hiring steps and role responsibilities. */
export type CareersPoint = {
  title: string;
  body: string;
};

/** Page copy for /careers. */
export type CareersPage = {
  eyebrow: string;
  headline: string;
  intro: string;
  /** Hero film URL, or null to hide the player. */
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

/** One opening. */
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
  page: CareersPage;
  roles: CareersRole[];
};

/** Page copy. */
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

/** Where the Apply button points. */
export function applyHref(role: Pick<CareersRole, "apply_url" | "title">, page: Pick<CareersPage, "apply_email">) {
  if (role.apply_url.trim()) return role.apply_url.trim();
  const subject = encodeURIComponent(`Application: ${role.title}`);
  return `mailto:${page.apply_email}?subject=${subject}`;
}
