// Built-in openings, taken from the YAIL Studios job descriptions.
// These always show on /careers. An admin edit at /admin/careers saves a database row with the same
// slug, and that row replaces the built-in version. To retire a role, remove it here.
import type { CareersRole } from "@/data/careers";

const form = (id: string) => `https://docs.google.com/forms/d/e/${id}/viewform`;

type Seed = Omit<CareersRole, "id" | "is_open" | "published" | "sort_order" | "location" | "employment_type"> &
  Partial<Pick<CareersRole, "location" | "employment_type">>;

const SEEDS: Seed[] = [
  {
    slug: "creative-director",
    title: "Creative Director",
    department: "Filmmaking / Craft",
    focus: "Pre-production and creative approval",
    reports_to: "COO (creative escalation to CEO)",
    pay: "Up to INR 50,000 / month",
    summary: "Turn the business brief into an approved, achievable story and protect its quality.",
    about:
      "We need a thoughtful storyteller who can turn a client's business need into a clear, achievable film concept and guide it through AI production and editing.",
    responsibilities: [
      {
        title: "Translate the pillars",
        body: "Lock all five pillars (objective, format, creative style, language and industry), plus audience, placement, CTA, references and claims, in a usable creative brief.",
      },
      { title: "Build the plan", body: "Produce the concept, script, timed beats, shot list, references and required asset list." },
      { title: "Check feasibility", body: "Agree difficult shots, budget and schedule with the Generator and Editor before pitching." },
      {
        title: "Secure approval",
        body: "Explain the idea; record the approved script, look and scope. Route commercial changes to the Client Partner.",
      },
      {
        title: "Direct and accept",
        body: "Give specific shot and edit notes. Approve the cut against story, product, brand and language requirements.",
      },
    ],
    collaborators: [
      "AI Generator and Editor, who take day-to-day creative direction from you.",
      "COO, who approves dates and scope.",
      "CEO, who resolves top-level creative decisions.",
    ],
    you_own: "Story, visual direction, shot priorities and creative acceptance within the approved brief.",
    you_flag: "Unsupported product claims, impossible shots, inconsistent client feedback or a brief that cannot fit the resources.",
    looking_for:
      "A portfolio or sample work that shows ideas and storytelling. Strong brief interpretation, clear rationale, feedback skills and curiosity about AI production. AI video experience is useful; specific tools can be taught.",
    ai_fit: "AI suggests creative routes and shot-list drafts. You decide the story, claims, cultural fit, feasibility and final quality.",
    success_measures: "Brief approval time, clear handoffs, avoidable rework and factual accuracy.",
    first_30_days: [
      "Days 1–10: co-develop briefs and observe reviews.",
      "By day 30: lead one supervised concept-to-edit cycle, with documented approvals and a useful Generator handoff.",
    ],
    how_to_apply: "Share your resume or profile, portfolio links and a short note on one creative decision you made and why.",
    apply_url: form("1FAIpQLSe5epZQfrpdpUdRa8qgjif6ekvrr6JltdQFdGyYtq-ZRDMvOw"),
  },
  {
    slug: "ai-video-generator",
    title: "AI Video Generator",
    department: "Filmmaking / Craft",
    focus: "Production",
    reports_to: "Creative Director",
    pay: "Up to INR 50,000 / month",
    summary: "Deliver usable, consistent shots from the approved plan while controlling attempts and spend.",
    about:
      "YAIL Studios is building a controlled AI-video production workflow. We are looking for a careful visual problem-solver who can generate consistent, usable shots from an approved creative plan.",
    responsibilities: [
      { title: "Translate the shots", body: "Prepare numbered prompts, references and settings from the approved action, framing and duration." },
      {
        title: "Control consistency",
        body: "Preserve faces, wardrobe, products and locations. Test difficult movement before full batches.",
      },
      {
        title: "Manage the budget",
        body: "Log billable seconds, attempts, assets and remaining credits. Seek approval before extra spend.",
      },
      {
        title: "Select usable clips",
        body: "Check motion, faces, hands and product details. Flag defects and propose fallbacks when tests fail.",
      },
      {
        title: "Package the handoff",
        body: "Send selected clips by shot ID, with usable ranges, versions, settings and a clear limitation / defect list.",
      },
    ],
    collaborators: [
      "Creative Director, who approves shot direction.",
      "CTO, who advises on technical workflow and infrastructure.",
      "COO, who approves extra spend or date changes.",
    ],
    you_own: "Prompt iteration, test order, reference preparation and technical selection inside the agreed creative and spend limits.",
    you_flag:
      "Persistent identity drift, impossible action, exhausted credits, unusable quality or projected overspend, flagged early with alternatives.",
    looking_for:
      "Evidence of careful visual experimentation, reference use and file organisation. Logical troubleshooting, accurate cost arithmetic and willingness to learn assigned models. Early-career applicants can show thoughtful experiments; tool names alone are not enough.",
    ai_fit: "AI can structure prompts and logs. You review every clip, track spend and decide whether a retry is worth it.",
    success_measures: "Accepted clips, spend per minute, retry rate and complete handoffs.",
    first_30_days: [
      "Days 1–10: reproduce reference-led tests and log every attempt.",
      "By day 30: complete a supervised shot batch inside its approved allowance and deliver an auditable handoff.",
    ],
    how_to_apply:
      "Share your resume, links to three examples of generated work and a short note explaining one failed generation and how you improved it.",
    apply_url: form("1FAIpQLSeGT-O4UXj-vVPIH02VBDGpqv2NuQr5PJtCU0HlUCS-pLyJJA"),
  },
  {
    slug: "video-editor",
    title: "Video Editor",
    department: "Filmmaking / Craft",
    focus: "Post-production",
    reports_to: "Creative Director",
    pay: "Up to INR 50,000 / month",
    summary: "Turn approved material into a clear, accurate, polished film and reliable delivery files.",
    about:
      "We need an editor who can turn generated clips and approved scripts into clear, polished brand films with strong pacing, clean sound and dependable delivery.",
    responsibilities: [
      {
        title: "Assemble the story",
        body: "Organise media and build a hook, progression, proof and CTA from the approved script and shot manifest.",
      },
      {
        title: "Finish the film",
        body: "Shape pacing, continuity, colour, dialogue, music and captions. Flag defects that editing cannot solve.",
      },
      {
        title: "Run review rounds",
        body: "Use one approved feedback list, labelled versions and a change log. Flag new scope before editing.",
      },
      {
        title: "Check the final file",
        body: "Verify copy, claims, names, language, sound, frames, aspect ratio and actual exported-file playback.",
      },
      {
        title: "Package delivery",
        body: "Give the Client Partner the approved masters, variants, status and archive link; keep an organised project.",
      },
    ],
    collaborators: [
      "Creative Director, who approves the cut.",
      "Client Partner, who coordinates client delivery.",
      "COO, who resolves scope or delivery escalations.",
    ],
    you_own: "Assembly, timing, technical finishing and export checks within the approved creative direction.",
    you_flag:
      "Unfixable artifacts, missing assets, uncertain music or voice permissions, inaccurate copy, or requests that compromise the agreed output.",
    looking_for:
      "A small edit portfolio or practical equivalent. Story sense, attention to audio and captions, organised project files and willingness to learn the studio export checklist. Early-career editors with strong samples are welcome.",
    ai_fit: "AI can draft captions and transcripts. You verify meaning, claims, timing, sound and the exported files.",
    success_measures: "Accurate exports, caption errors, revision rounds and organised archives.",
    first_30_days: [
      "Days 1–10: learn our naming, review and export standards.",
      "By day 30: finish one supervised project with accurate captions, a clean approval trail and a complete archive.",
    ],
    how_to_apply: "Share your resume and links to two or three edits, with a brief note about your role in each.",
    apply_url: form("1FAIpQLSdD1VPl7V-HQFUY6iag2lyOWNEgyONZ-a9kZqeJty9hSHOFkg"),
  },
  {
    slug: "client-partner",
    title: "Client Partner",
    department: "Business / Commercial",
    focus: "Sales and client care",
    reports_to: "COO",
    pay: "Up to INR 35,000 / month",
    summary: "Own the commercial relationship, clear briefs and dependable client communication.",
    about:
      "YAIL Studios makes AI-native films for brands. We are looking for a clear, organised communicator to guide clients from the first conversation through final delivery.",
    responsibilities: [
      { title: "Qualify and close", body: "Confirm problem, buyer, budget and next step. Track leads and use approved pricing." },
      {
        title: "Build the intake",
        body: "Record objective, audience, offer, placement, language and constraints. Arrange the Creative Director call.",
      },
      {
        title: "Lock the agreement",
        body: "Document scope, review rounds, payment and approvals. Confirm dates with the delivery team.",
      },
      {
        title: "Manage feedback",
        body: "Send useful updates, collect one approved feedback list and maintain the change / decision log.",
      },
      {
        title: "Deliver and retain",
        body: "Send approved versions, follow up invoices, confirm acceptance and ask for repeat work.",
      },
    ],
    collaborators: [
      "Creative Director, for the brief and creative approval.",
      "AI Generator and Editor, for production capacity.",
      "COO, for commercial exceptions.",
    ],
    you_own: "Client tracker, meeting notes, follow-up cadence, feedback consolidation and approved delivery communication.",
    you_flag: "Missed payment, conflicting approvers, unrealistic promises or delivery risk. You never silently expand the job.",
    looking_for:
      "Entry-level friendly. Clear speaking and writing, reliable follow-up, organised notes, calm client handling and comfort with basic spreadsheets and calendars. Early-career candidates are welcome; strong communication and ownership matter most.",
    ai_fit: "AI drafts discovery prompts and meeting recaps. You verify the facts, negotiate and own every client commitment.",
    success_measures: "Complete briefs, timely follow-up, consolidated feedback and collection action.",
    first_30_days: [
      "Days 1–10: shadow client calls and work from our templates.",
      "By day 30: run supervised client intake, consolidated feedback and delivery updates on your own.",
    ],
    how_to_apply:
      "Share your resume and a short note about one time you handled a client, customer or team request clearly. A writing sample is welcome.",
    apply_url: form("1FAIpQLSeHmg2X0yWvkLYKoHlyVEAUmFLVY6GWVSR0LvezpADrNWLhew"),
  },
  {
    slug: "content-creator",
    title: "Content Creator — Capture and Social Distribution",
    department: "Business / Commercial",
    focus: "Marketing, capture and distribution",
    reports_to: "COO",
    pay: "Up to INR 40,000 / month",
    summary: "Capture the people and process behind YAIL and turn approved footage into consistent social content.",
    about:
      "Capture and package the real people, process and progress behind YAIL Studios. This role leads filming, short-form content preparation and social publishing coordination.",
    responsibilities: [
      {
        title: "Capture planned stories",
        body: "Frame and record people, process, events and approved client outcomes with clear picture and sound.",
      },
      {
        title: "Build the publishing package",
        body: "Select footage and prepare simple edits, captions, aspect ratios and publishing notes.",
      },
      {
        title: "Run the content calendar",
        body: "Schedule approved posts, keep asset and status records and coordinate coverage with the presenter.",
      },
      {
        title: "Protect permissions and files",
        body: "Check release status, keep confidential material private, organise originals and maintain retrievable versions.",
      },
      {
        title: "Measure and improve",
        body: "Record objective-linked engagement and enquiries; test one useful creative or distribution change at a time.",
      },
    ],
    collaborators: [
      "Creative Director, who advises on craft.",
      "Our on-camera presenter, who coordinates story and talent.",
      "Client Partner, who confirms release permission and receives leads.",
    ],
    you_own: "Capture plan, technical recording, first-pass selects, content packaging and calendar records.",
    you_flag: "Missing consent, publishing errors, private client content, inaccurate claims or channel access problems.",
    looking_for:
      "Interest in phone / camera capture and short-form content. Framing, sound awareness, organisation and curiosity about distribution. Personal gear is not required; phone-camera skill and good judgement are enough to start.",
    ai_fit: "AI can draft captions and crops. You check framing, audio, privacy, permissions and the final post.",
    success_measures: "Usable footage, approved posts, consent records and qualified enquiries.",
    first_30_days: [
      "Days 1–10: learn our naming, access and consent workflow.",
      "By day 30: own a small scheduled series, maintain the archive and report content outcomes.",
    ],
    how_to_apply:
      "Share your resume or profile and links to two examples of captured or edited content, and tell us what you personally handled.",
    apply_url: form("1FAIpQLSdirMGhmGWQBIPiWFw9fpjIdniqGCc_P_HzTJAuH_ErVcoA0Q"),
  },
  {
    slug: "on-camera-creator",
    title: "On-Camera Creator — Presenter and Client Stories",
    department: "Business / Commercial",
    focus: "Marketing, presentation and client stories",
    reports_to: "COO",
    pay: "Up to INR 40,000 / month",
    summary: "Present YAIL clearly on camera and lead client interviews, testimonials and human stories.",
    about:
      "Help people understand the people and thinking behind YAIL Studios. This role leads on-camera explainers, client interviews and studio stories.",
    responsibilities: [
      { title: "Present the studio", body: "Host short explainers, introductions and process stories in a clear, natural style." },
      {
        title: "Lead client stories",
        body: "Prepare and conduct permission-based interviews; capture factual testimonials without feeding claims.",
      },
      {
        title: "Shape publishable stories",
        body: "Propose hooks, questions and story beats for approved studio and market content.",
      },
      {
        title: "Protect client trust",
        body: "Check consent, product confidentiality and factual accuracy before anything is published.",
      },
      {
        title: "Support the content calendar",
        body: "Coordinate capture times with the second creator; provide backup filming and basic distribution support.",
      },
    ],
    collaborators: [
      "Creative Director, who advises on craft.",
      "Client Partner, who confirms client release permission and receives qualified leads.",
      "Our second creator (capture and distribution), on the content calendar.",
    ],
    you_own: "On-camera preparation, interview questions and first-pass story selection.",
    you_flag: "Missing consent, unverified claims, sensitive client details, complaints or collaboration risk.",
    looking_for:
      "Comfort speaking to camera and listening to people. Clear, warm communication and interview judgement. Polished looks, a particular accent or a particular gender are not job requirements. Clear communication and trust matter more than a polished setup.",
    ai_fit: "AI can draft interview prompts and transcripts. You build trust, obtain consent and verify every quote.",
    success_measures: "Clear presentation, usable interviews, verified quotes and consent records.",
    first_30_days: [
      "Days 1–10: practise approved introductions and observe interviews.",
      "By day 30: own a small approved interview / explainer series with documented permissions.",
    ],
    how_to_apply:
      "Share your resume or profile and one short on-camera sample (a phone recording is fine), plus a note about a topic you would explain to a small-business owner.",
    apply_url: form("1FAIpQLSfjiA29jvBgDmaYDLIf2FC1hTFGbexHZR3Oi_15UsvPe_A8iw"),
  },
];

/** Prefix for built-in role ids. They are not database ids, so saving one inserts a new row. */
export const BUILT_IN_ID_PREFIX = "built-in:";

export const BUILT_IN_ROLES: CareersRole[] = SEEDS.map((seed, index) => ({
  location: "Bengaluru, India",
  employment_type: "Full-time",
  ...seed,
  id: `${BUILT_IN_ID_PREFIX}${seed.slug}`,
  is_open: true,
  published: true,
  sort_order: index,
}));

export function isBuiltInId(id: string) {
  return id.startsWith(BUILT_IN_ID_PREFIX);
}
