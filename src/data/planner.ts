export const PLANNER_TASK_STATUSES = ["open", "doing", "done", "blocked", "on_hold"] as const;
export type PlannerTaskStatus = (typeof PLANNER_TASK_STATUSES)[number];

export const PLANNER_TASK_PRIORITIES = ["high", "medium", "low"] as const;
export type PlannerTaskPriority = (typeof PLANNER_TASK_PRIORITIES)[number];

export const PLANNER_CONTACT_STATUSES = ["new", "contacted", "active", "won", "lost", "paused"] as const;
export type PlannerContactStatus = (typeof PLANNER_CONTACT_STATUSES)[number];

export const PLANNER_ENTRY_KINDS = [
  "meet",
  "contacted",
  "outcome",
  "next",
  "requirement",
  "pitch",
  "note",
  "scheduled",
  "ask",
] as const;

/** A logged meeting, not a note or a plan. */
export const PLANNER_MEET_KINDS = ["meet", "contacted", "outcome"] as const;
export type PlannerEntryKind = (typeof PLANNER_ENTRY_KINDS)[number];

export type PlannerMember = {
  id: string;
  email: string;
  display_name: string;
  slug: string;
  role_title: string | null;
  is_ceo: boolean;
  /** Core agents unlock gated ops (finances, etc.). */
  is_core: boolean;
  active: boolean;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
};

/** Safe fields for the spy login agent picker (no emails / hashes). */
export type PlannerLoginAgent = {
  id: string;
  display_name: string;
  slug: string;
  role_title: string | null;
};

export type PlannerTask = {
  id: string;
  title: string;
  notes: string | null;
  deadline: string | null;
  status: PlannerTaskStatus;
  priority: PlannerTaskPriority;
  created_by: string;
  assignee_id: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  /** Joined for UI */
  assignee?: PlannerMember | null;
  creator?: PlannerMember | null;
  milestone_id: string | null;
  /** Joined when the task hangs under a target. */
  milestone?: { id: string; title: string } | null;
  completion_note: string | null;
  /** Progress marks on the task log. */
  progress_count: number;
  /** Roadblocks that have not been sorted. */
  open_roadblocks: number;
};

export const PLANNER_TASK_LOG_KINDS = ["progress", "roadblock"] as const;
export type PlannerTaskLogKind = (typeof PLANNER_TASK_LOG_KINDS)[number];

export type PlannerTaskLog = {
  id: string;
  task_id: string;
  kind: PlannerTaskLogKind;
  body: string;
  resolved_at: string | null;
  created_by: string;
  created_at: string;
  creator?: PlannerMember | null;
};

export type PlannerTaskBoardTone = "idle" | "moving" | "roadblock" | "done" | "hold";

export function isPlannerTaskLogKind(v: unknown): v is PlannerTaskLogKind {
  return PLANNER_TASK_LOG_KINDS.includes(v as PlannerTaskLogKind);
}

/** Board color: yellow beats everything, then done, then moving, otherwise red. */
export function plannerTaskBoardTone(task: {
  status: PlannerTaskStatus;
  progress_count?: number;
  open_roadblocks?: number;
}): PlannerTaskBoardTone {
  if (task.status === "on_hold") return "hold";
  if ((task.open_roadblocks ?? 0) > 0) return "roadblock";
  if (task.status === "done") return "done";
  if (task.status === "doing" || (task.progress_count ?? 0) > 0) return "moving";
  return "idle";
}

export function plannerTaskBoardLabel(tone: PlannerTaskBoardTone) {
  switch (tone) {
    case "roadblock":
      return "Roadblock";
    case "done":
      return "Done";
    case "moving":
      return "Moving";
    case "idle":
      return "Not moving";
    case "hold":
      return "On hold";
  }
}

export const PLANNER_FIRST_TOUCH_SIDES = ["us", "them"] as const;
export type PlannerFirstTouchSide = (typeof PLANNER_FIRST_TOUCH_SIDES)[number];

export const PLANNER_FIRST_TOUCH_CHANNELS = [
  "email",
  "call",
  "whatsapp",
  "instagram",
  "linkedin",
  "meet",
  "referral",
  "other",
] as const;
export type PlannerFirstTouchChannel = (typeof PLANNER_FIRST_TOUCH_CHANNELS)[number];

export const PLANNER_FIRST_TOUCH_NOTES = [
  "Waiting for reply",
  "Got a reply",
  "No response yet",
  "Left a message",
  "Scheduled next step",
] as const;

export type PlannerContact = {
  id: string;
  name: string;
  company: string | null;
  role_title: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  notes: string | null;
  contacted: boolean;
  status: PlannerContactStatus;
  next_follow_up_at: string | null;
  follow_up_booked: boolean;
  immediate_need: string | null;
  requirement: string | null;
  meet_count: number;
  pitch: string | null;
  /** Who started the first interaction. */
  first_touch_side: PlannerFirstTouchSide | null;
  /** Channel of the first interaction. */
  first_touch_channel: PlannerFirstTouchChannel | null;
  /** Status of that first move, e.g. Waiting for reply. */
  first_touch_note: string | null;
  owner_id: string | null;
  bio_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  owner?: PlannerMember | null;
  entries?: PlannerContactEntry[];
};

export function isPlannerFirstTouchSide(v: unknown): v is PlannerFirstTouchSide {
  return PLANNER_FIRST_TOUCH_SIDES.includes(v as PlannerFirstTouchSide);
}

export function isPlannerFirstTouchChannel(v: unknown): v is PlannerFirstTouchChannel {
  return PLANNER_FIRST_TOUCH_CHANNELS.includes(v as PlannerFirstTouchChannel);
}

export function plannerFirstTouchChannelLabel(channel: PlannerFirstTouchChannel) {
  switch (channel) {
    case "email":
      return "Email";
    case "call":
      return "Call";
    case "whatsapp":
      return "WhatsApp";
    case "instagram":
      return "Instagram";
    case "linkedin":
      return "LinkedIn";
    case "meet":
      return "In person";
    case "referral":
      return "Referral";
    case "other":
      return "Other";
  }
}

/** One-line summary for create + timeline. */
export function plannerFirstTouchLine(input: {
  side: PlannerFirstTouchSide | null;
  channel: PlannerFirstTouchChannel | null;
  note?: string | null;
}) {
  const note = input.note?.trim() || null;
  if (!input.side || !input.channel) return note;
  const channel = plannerFirstTouchChannelLabel(input.channel).toLowerCase();
  const action =
    input.side === "us"
      ? input.channel === "email"
        ? "Sent out an email"
        : input.channel === "call"
          ? "Called them"
          : input.channel === "whatsapp"
            ? "Messaged on WhatsApp"
            : input.channel === "instagram"
              ? "Reached on Instagram"
              : input.channel === "linkedin"
                ? "Reached on LinkedIn"
                : input.channel === "meet"
                  ? "Met in person"
                  : input.channel === "referral"
                    ? "Got in through a referral"
                    : `Reached out (${channel})`
      : input.channel === "email"
        ? "They emailed us"
        : input.channel === "call"
          ? "They called us"
          : input.channel === "whatsapp"
            ? "They messaged on WhatsApp"
            : input.channel === "instagram"
              ? "They reached on Instagram"
              : input.channel === "linkedin"
                ? "They reached on LinkedIn"
                : input.channel === "meet"
                  ? "They came to us in person"
                  : input.channel === "referral"
                    ? "They came through a referral"
                    : `They reached out (${channel})`;
  return note ? `${action}, ${note.charAt(0).toLowerCase()}${note.slice(1)}` : action;
}

export type PlannerContactEntry = {
  id: string;
  contact_id: string;
  kind: PlannerEntryKind;
  body: string;
  scheduled_at: string | null;
  created_by: string;
  created_at: string;
  creator?: PlannerMember | null;
};

export type PlannerMeeting = {
  id: string;
  title: string;
  notes: string | null;
  starts_at: string | null;
  ends_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  attendee_ids: string[];
};

export type PlannerPostImage = {
  id: string;
  post_id: string;
  url: string;
  label: string | null;
  sort_order: number;
};

export type PlannerPost = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  author?: PlannerMember | null;
  images: PlannerPostImage[];
};

export type PlannerNoteImage = {
  id: string;
  note_id: string;
  url: string;
  label: string | null;
  sort_order: number;
};

export type PlannerNote = {
  id: string;
  member_id: string;
  author_id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
  author?: PlannerMember | null;
  images: PlannerNoteImage[];
};

export function isPlannerTaskStatus(v: unknown): v is PlannerTaskStatus {
  return PLANNER_TASK_STATUSES.includes(v as PlannerTaskStatus);
}

export function isPlannerTaskPriority(v: unknown): v is PlannerTaskPriority {
  return PLANNER_TASK_PRIORITIES.includes(v as PlannerTaskPriority);
}

export function plannerTaskPriorityLabel(priority: PlannerTaskPriority) {
  switch (priority) {
    case "high":
      return "High";
    case "medium":
      return "Medium";
    case "low":
      return "Low";
  }
}

const PRIORITY_RANK: Record<PlannerTaskPriority, number> = { high: 0, medium: 1, low: 2 };

export function comparePlannerTaskPriority(a: PlannerTaskPriority, b: PlannerTaskPriority, highFirst = true) {
  const diff = PRIORITY_RANK[a] - PRIORITY_RANK[b];
  return highFirst ? diff : -diff;
}

export function isPlannerContactStatus(v: unknown): v is PlannerContactStatus {
  return PLANNER_CONTACT_STATUSES.includes(v as PlannerContactStatus);
}

export function isPlannerEntryKind(v: unknown): v is PlannerEntryKind {
  return PLANNER_ENTRY_KINDS.includes(v as PlannerEntryKind);
}

export function plannerTaskStatusLabel(s: PlannerTaskStatus) {
  switch (s) {
    case "open":
      return "Open";
    case "doing":
      return "Doing";
    case "done":
      return "Done";
    case "blocked":
      return "Blocked";
    case "on_hold":
      return "On hold";
  }
}

export function plannerContactStatusLabel(s: PlannerContactStatus) {
  switch (s) {
    case "new":
      return "New";
    case "contacted":
      return "Contacted";
    case "active":
      return "Active";
    case "won":
      return "Signed";
    case "lost":
      return "Lost";
    case "paused":
      return "Paused";
  }
}

export function plannerMeetCount(entries: { kind: string }[] | undefined) {
  return (entries ?? []).filter((entry) => (PLANNER_MEET_KINDS as readonly string[]).includes(entry.kind)).length;
}

export function plannerEntryKindLabel(k: PlannerEntryKind) {
  switch (k) {
    case "meet":
      return "Meet";
    case "contacted":
      return "Contacted";
    case "outcome":
      return "What happened";
    case "next":
      return "Next step";
    case "requirement":
      return "Requirement";
    case "pitch":
      return "Pitch";
    case "note":
      return "Note";
    case "scheduled":
      return "Scheduled";
    case "ask":
      return "They asked";
  }
}

export type PlannerNavItem = {
  href: string;
  label: string;
  hint?: string;
  /** Hide from agents who are not core. */
  coreOnly?: boolean;
};

export const PLANNER_NAV: { id: string; label: string; items: PlannerNavItem[] }[] = [
  {
    id: "main",
    label: "Main",
    items: [
      { href: "/planner/tasks", label: "Planner", hint: "Todos and deadlines" },
      { href: "/planner/milestones", label: "Milestones", hint: "Studio targets" },
      { href: "/planner/follow-ups/contacts", label: "Contacts", hint: "People we know" },
      { href: "/planner/follow-ups", label: "Follow ups", hint: "Calls" },
      { href: "/planner/finances", label: "Finances", hint: "Money in and out", coreOnly: true },
      { href: "/planner/clients", label: "Client work", hint: "Videos, links, prompts" },
      { href: "/planner/directory", label: "Directory", hint: "Links we keep" },
      { href: "/planner/people", label: "People", hint: "Tasks by person" },
      { href: "/planner/feed", label: "Feed", hint: "What the team is saying" },
    ],
  },
];

export const PLANNER_DIRECTORY_KINDS = ["drive", "instagram", "website", "doc", "other"] as const;
export type PlannerDirectoryKind = (typeof PLANNER_DIRECTORY_KINDS)[number];

export const PLANNER_PAYMENT_METHODS = ["upi", "bank"] as const;
export type PlannerPaymentMethod = (typeof PLANNER_PAYMENT_METHODS)[number];

export const PLANNER_FINANCE_KINDS = ["expense", "revenue"] as const;
export type PlannerFinanceKind = (typeof PLANNER_FINANCE_KINDS)[number];

export const PLANNER_CLIENT_ITEM_KINDS = ["video", "work"] as const;
export type PlannerClientItemKind = (typeof PLANNER_CLIENT_ITEM_KINDS)[number];

export function isPlannerClientItemKind(v: unknown): v is PlannerClientItemKind {
  return PLANNER_CLIENT_ITEM_KINDS.includes(v as PlannerClientItemKind);
}

export type PlannerClient = {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  videos_done: number;
  videos_total: number;
  work_done: number;
  work_total: number;
  link_count: number;
  videos: { id: string; title: string; done: boolean }[];
};

export type PlannerClientItem = {
  id: string;
  client_id: string;
  kind: PlannerClientItemKind;
  title: string;
  done: boolean;
  created_at: string;
};

export type PlannerClientLink = {
  id: string;
  client_id: string;
  label: string;
  url: string;
  created_at: string;
};

export type PlannerClientPromptGroup = {
  id: string;
  client_id: string;
  name: string;
  created_at: string;
};

export type PlannerClientPrompt = {
  id: string;
  client_id: string;
  group_id: string | null;
  title: string;
  category: string | null;
  body: string;
  created_at: string;
};

export type PlannerClientPage = {
  client: { id: string; name: string; created_by: string };
  items: PlannerClientItem[];
  links: PlannerClientLink[];
  groups: PlannerClientPromptGroup[];
  prompts: PlannerClientPrompt[];
  promptsLocked: boolean;
};

export type PlannerDirectoryItem = {
  id: string;
  title: string;
  blurb: string | null;
  kind: PlannerDirectoryKind;
  url: string;
  label: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  creator?: PlannerMember | null;
};

export type PlannerFinanceEntry = {
  id: string;
  kind: PlannerFinanceKind;
  amount: number;
  currency: string;
  title: string;
  party: string;
  payment_method: PlannerPaymentMethod;
  notes: string | null;
  paid_at: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  creator?: PlannerMember | null;
};

export function isPlannerDirectoryKind(v: unknown): v is PlannerDirectoryKind {
  return PLANNER_DIRECTORY_KINDS.includes(v as PlannerDirectoryKind);
}

export function isPlannerPaymentMethod(v: unknown): v is PlannerPaymentMethod {
  return PLANNER_PAYMENT_METHODS.includes(v as PlannerPaymentMethod);
}

export function isPlannerFinanceKind(v: unknown): v is PlannerFinanceKind {
  return PLANNER_FINANCE_KINDS.includes(v as PlannerFinanceKind);
}

export const PLANNER_MILESTONE_STATUSES = ["queued", "moving", "stuck", "landed"] as const;
export type PlannerMilestoneStatus = (typeof PLANNER_MILESTONE_STATUSES)[number];

export const PLANNER_MILESTONE_ENTRY_KINDS = ["move", "decision", "blocker", "proof"] as const;
export type PlannerMilestoneEntryKind = (typeof PLANNER_MILESTONE_ENTRY_KINDS)[number];

export const PLANNER_MILESTONE_HORIZONS = ["quarter", "someday"] as const;
export type PlannerMilestoneHorizon = (typeof PLANNER_MILESTONE_HORIZONS)[number];

export const PLANNER_MILESTONE_ROLES = ["owner", "helper"] as const;
export type PlannerMilestoneRole = (typeof PLANNER_MILESTONE_ROLES)[number];

export type PlannerMilestonePerson = PlannerMember & { milestone_role: PlannerMilestoneRole };

export type PlannerMilestoneLink = {
  id: string;
  title: string;
  status: PlannerMilestoneStatus;
};

export type PlannerMilestoneCrewInput = {
  member_id: string;
  role: PlannerMilestoneRole;
};

export type PlannerMilestone = {
  id: string;
  title: string;
  intent: string | null;
  done_when: string | null;
  status: PlannerMilestoneStatus;
  horizon: PlannerMilestoneHorizon;
  target_on: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  crew: PlannerMilestonePerson[];
  waiting_on: PlannerMilestoneLink[];
  open_tasks: number;
  creator?: PlannerMember | null;
};

export type PlannerMilestoneEntry = {
  id: string;
  milestone_id: string;
  kind: PlannerMilestoneEntryKind;
  body: string;
  proof_url: string | null;
  proof_ref: string | null;
  created_by: string;
  created_at: string;
  creator?: PlannerMember | null;
};

export function isPlannerMilestoneStatus(v: unknown): v is PlannerMilestoneStatus {
  return PLANNER_MILESTONE_STATUSES.includes(v as PlannerMilestoneStatus);
}

export function isPlannerMilestoneEntryKind(v: unknown): v is PlannerMilestoneEntryKind {
  return PLANNER_MILESTONE_ENTRY_KINDS.includes(v as PlannerMilestoneEntryKind);
}

export function isPlannerMilestoneHorizon(v: unknown): v is PlannerMilestoneHorizon {
  return PLANNER_MILESTONE_HORIZONS.includes(v as PlannerMilestoneHorizon);
}

export function plannerMilestoneHorizonLabel(horizon: PlannerMilestoneHorizon) {
  return horizon === "someday" ? "Someday" : "This quarter";
}

/** The aim date has passed and the target has not landed. */
export function plannerMilestoneIsSlipping(row: { status: PlannerMilestoneStatus; target_on: string | null }) {
  if (row.status === "landed" || !row.target_on) return false;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return row.target_on < today;
}

export function parseMilestoneCrew(value: unknown): PlannerMilestoneCrewInput[] {
  if (!Array.isArray(value)) return [];
  const out: PlannerMilestoneCrewInput[] = [];
  const seen = new Set<string>();
  let hasOwner = false;
  for (const item of value) {
    const member_id =
      typeof item === "string" ? item.trim() : String((item as { member_id?: unknown })?.member_id ?? "").trim();
    if (!member_id || seen.has(member_id)) continue;
    const raw = typeof item === "string" ? "helper" : (item as { role?: unknown }).role;
    let role: PlannerMilestoneRole = raw === "owner" ? "owner" : "helper";
    if (role === "owner") {
      if (hasOwner) role = "helper";
      else hasOwner = true;
    }
    seen.add(member_id);
    out.push({ member_id, role });
  }
  return out;
}

export function cleanProofUrl(value: unknown): { url: string | null } | { error: string } {
  const text = String(value ?? "").trim();
  if (!text) return { url: null };
  if (!/^https?:\/\//i.test(text)) return { error: "Proof link should start with http:// or https://" };
  return { url: text };
}

export function plannerMilestoneStatusLabel(s: PlannerMilestoneStatus) {
  switch (s) {
    case "queued":
      return "Queued";
    case "moving":
      return "In motion";
    case "stuck":
      return "Blocked";
    case "landed":
      return "Landed";
  }
}

export function plannerMilestoneEntryLabel(k: PlannerMilestoneEntryKind) {
  switch (k) {
    case "move":
      return "Moved";
    case "decision":
      return "Decided";
    case "blocker":
      return "Blocked";
    case "proof":
      return "Proof";
  }
}

export function plannerDirectoryKindLabel(kind: PlannerDirectoryKind) {
  switch (kind) {
    case "drive":
      return "Drive";
    case "instagram":
      return "Instagram";
    case "website":
      return "Website";
    case "doc":
      return "Doc";
    case "other":
      return "Other";
  }
}

export function plannerPaymentMethodLabel(method: PlannerPaymentMethod) {
  switch (method) {
    case "upi":
      return "UPI";
    case "bank":
      return "Bank Transfer";
  }
}

export function plannerFinanceKindLabel(kind: PlannerFinanceKind) {
  switch (kind) {
    case "expense":
      return "Expense";
    case "revenue":
      return "Revenue";
  }
}

export function formatPlannerMoney(amount: number, currency = "INR") {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `₹${amount.toLocaleString("en-IN")}`;
  }
}

export function plannerNavActive(pathname: string, item: PlannerNavItem) {
  if (item.href === "/planner/feed") {
    return pathname === "/planner/feed" || pathname.startsWith("/planner/post");
  }
  if (item.href === "/planner/follow-ups" && pathname.startsWith("/planner/follow-ups/contacts")) return false;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function plannerPageMeta(pathname: string) {
  for (const group of PLANNER_NAV) {
    for (const item of group.items) {
      if (plannerNavActive(pathname, item)) {
        return { group: group.label, title: item.label, hint: item.hint ?? "" };
      }
    }
  }
  if (pathname.startsWith("/planner/people/")) {
    return { group: "People", title: "Person", hint: "Tasks, posts, notes" };
  }
  if (pathname.startsWith("/planner/follow-ups/contacts")) {
    return { group: "Work", title: "Contacts", hint: "People we know" };
  }
  if (pathname.startsWith("/planner/follow-ups/")) {
    return { group: "Work", title: "Contact", hint: "Follow up log" };
  }
  if (pathname.startsWith("/planner/directory")) {
    return { group: "Ops", title: "Directory", hint: "Links we keep" };
  }
  if (pathname.startsWith("/planner/finances")) {
    return { group: "Ops", title: "Finances", hint: "Money in and out" };
  }
  return { group: "Planner", title: "Studio", hint: "" };
}

export type PlannerBio = {
  id: string;
  slug: string;
  full_name: string;
  preferred_name: string | null;
  pronouns: string | null;
  company: string | null;
  role_title: string | null;
  department: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  website: string | null;
  linkedin: string | null;
  instagram: string | null;
  city: string | null;
  country: string | null;
  industry: string | null;
  languages: string | null;
  category: PlannerBioCategory;
  label: string | null;
  relationship: string | null;
  source: string | null;
  introduced_by: string | null;
  birthday: string | null;
  bio: string | null;
  notes: string | null;
  owner_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  owner?: PlannerMember | null;
};

export type PlannerBioSuggestions = {
  pronouns: string[];
  company: string[];
  role_title: string[];
  department: string[];
  city: string[];
  country: string[];
  industry: string[];
  languages: string[];
  relationship: string[];
  source: string[];
  introduced_by: string[];
  misc_label: string[];
};

export type PlannerBioCategory = "lead" | "sponsor" | "misc";

export const PLANNER_LEAD_LABELS = ["Warm", "Hot", "Cold", "Client"];
export const PLANNER_SPONSOR_LABELS = ["Big", "Small", "Medium"];

export const PLANNER_BIO_CATEGORY_COLOR: Record<PlannerBioCategory, string> = {
  lead: "#f5a524",
  sponsor: "#c084fc",
  misc: "#5b8cff",
};

export function plannerBioCategory(value: unknown): PlannerBioCategory {
  const text = String(value ?? "").trim().toLowerCase();
  if (text === "lead" || text === "sponsor" || text === "misc") return text;
  return "misc";
}

export function plannerBioLabel(category: PlannerBioCategory, value: unknown): string | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const set = category === "lead" ? PLANNER_LEAD_LABELS : category === "sponsor" ? PLANNER_SPONSOR_LABELS : null;
  if (!set) return text;
  return set.find((item) => item.toLowerCase() === text.toLowerCase()) ?? null;
}

export function plannerBioBanner(category: PlannerBioCategory, label: string | null) {
  if (category === "lead") {
    if (!label) return "Lead";
    if (label.toLowerCase() === "client") return "Client";
    return `${label} lead`;
  }
  if (category === "sponsor") return label ? `${label} sponsor` : "Sponsor";
  return label?.trim() || "Misc";
}

export const PLANNER_BIO_RELATIONSHIPS = ["Client", "Press", "Vendor", "Talent", "Partner", "Friend", "Studio"];
export const PLANNER_BIO_SOURCES = ["Referral", "Event", "Email", "Instagram", "On set", "Cold call"];
export const PLANNER_BIO_PRONOUNS = ["She", "He", "They"];

const BIO_SUGGEST_KEYS = [
  "pronouns",
  "company",
  "role_title",
  "department",
  "city",
  "country",
  "industry",
  "languages",
  "relationship",
  "source",
  "introduced_by",
] as const;

export function plannerBioSuggestions(rows: PlannerBio[]): PlannerBioSuggestions {
  const starters: Partial<Record<(typeof BIO_SUGGEST_KEYS)[number], string[]>> = {
    pronouns: PLANNER_BIO_PRONOUNS,
    relationship: PLANNER_BIO_RELATIONSHIPS,
    source: PLANNER_BIO_SOURCES,
  };
  const out = {} as PlannerBioSuggestions;
  for (const key of BIO_SUGGEST_KEYS) {
    const set = new Set<string>(starters[key] ?? []);
    for (const row of rows) {
      const value = row[key];
      if (typeof value === "string" && value.trim()) set.add(value.trim());
    }
    out[key] = [...set].sort((a, b) => a.localeCompare(b));
  }
  const misc = new Set<string>();
  for (const row of rows) {
    if (row.category === "misc" && row.label?.trim()) misc.add(row.label.trim());
  }
  out.misc_label = [...misc].sort((a, b) => a.localeCompare(b));
  return out;
}

/** Emphasized name everywhere: legal / full name first. */
export function plannerBioDisplayName(bio: Pick<PlannerBio, "full_name" | "preferred_name">) {
  return bio.full_name.trim() || bio.preferred_name?.trim() || "Unnamed";
}

/** What we call them — only when different from the full name. */
export function plannerBioCalledName(bio: Pick<PlannerBio, "full_name" | "preferred_name">) {
  const full = bio.full_name.trim();
  const called = bio.preferred_name?.trim() || "";
  if (!called || called.toLowerCase() === full.toLowerCase()) return null;
  return called;
}

export function draftFromBio(bio: PlannerBio) {
  return {
    full_name: bio.full_name,
    preferred_name: bio.preferred_name ?? "",
    pronouns: bio.pronouns ?? "",
    company: bio.company ?? "",
    role_title: bio.role_title ?? "",
    department: bio.department ?? "",
    industry: bio.industry ?? "",
    email: bio.email ?? "",
    phone: bio.phone ?? "",
    whatsapp: bio.whatsapp ?? "",
    website: bio.website ?? "",
    linkedin: bio.linkedin ?? "",
    instagram: bio.instagram ?? "",
    city: bio.city ?? "",
    country: bio.country ?? "",
    languages: bio.languages ?? "",
    category: bio.category ?? "misc",
    label: bio.label ?? "",
    relationship: bio.relationship ?? "",
    source: bio.source ?? "",
    introduced_by: bio.introduced_by ?? "",
    birthday: bio.birthday ?? "",
    bio: bio.bio ?? "",
    notes: bio.notes ?? "",
    owner_id: bio.owner_id ?? "",
  };
}

export function slugifyPlannerName(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "member";
}
