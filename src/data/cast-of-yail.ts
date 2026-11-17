export const CAST_HOME = "/the-cast-of-yail";
export const CAST_EPISODES = "/the-cast-of-yail/episodes";
export const CAST_CAST = "/the-cast-of-yail/cast";
export const CAST_LOGO = "/images/COYAIL.png";

export function episodePath(slug: string) {
  return `${CAST_EPISODES}/${slug}`;
}

export type CoyailShow = {
  title: string;
  tagline: string;
  logline: string;
  setting: string;
  backstory: string;
  plot: string;
  logo_url: string;
};

export type CoyailPerson = {
  id: string;
  slug: string;
  name: string;
  epithet: string;
  wound_title: string;
  connection: string;
  hurts: string;
  pattern: string;
  loves: string;
  growth: string;
  revealing_moment: string;
  portrait_url: string | null;
  sort_order: number;
  published: boolean;
};

export type CoyailEpisodeKind = "episode" | "spec_ad";

export type CoyailEpisode = {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  episode_no: number;
  kind: CoyailEpisodeKind;
  brand_name: string;
  brand_logo_url: string | null;
  media_url: string | null;
  poster_url: string | null;
  media_type: "video" | "image" | null;
  sort_order: number;
  published: boolean;
};

export type CastBundle = {
  ready: boolean;
  show: CoyailShow;
  people: CoyailPerson[];
  episodes: CoyailEpisode[];
};

export const SEED_SHOW: CoyailShow = {
  title: "The Cast of YAIL",
  tagline: "An AI sitcom. Bangalore.",
  logline: "Six people, one floor, and the habits that keep them from asking for what they want.",
  setting: "Bangalore",
  backstory:
    "They did not plan to become a group. Reyansh needed a quiet table. Leon needed a room that was not the gym. SAM had a spare floor and more animals than company. Lisa was already running the place like a company nobody had hired her to run. Kathy came for one party. Savvana told her family she was visiting a friend. The city is loud. The floor above the cafe is where the week actually happens.",
  plot:
    "Each episode is one Bangalore evening that gets slightly out of hand. A plan is cancelled. Someone films a moment they should not. Someone pays for the whole table and then wonders who would have stayed anyway. Lisa is already three steps ahead of a client who still will not say her name right. Kathy's mother is typing. Savvana is outside, rehearsing the version of the night she can take home. SAM wants the room to choose him. Savvana wants the room to let her choose. Some evenings are spec ads: a brand walks in and has to survive the group. The logo stays on the episode.",
  logo_url: CAST_LOGO,
};

export const SEED_PEOPLE: CoyailPerson[] = [
  {
    id: "reyansh",
    slug: "reyansh",
    name: "Reyansh",
    epithet: "Smart, studious, and hard to disappoint out loud.",
    wound_title: "He provided for me. He barely knew me.",
    connection:
      "His father was around, and financially dependable, but rarely gave him time, attention, or real curiosity. Being smart and studious began as a way to earn that attention. Eventually he stopped showing how much it mattered.",
    hurts: "Someone cancelling plans, forgetting something important, or checking their phone while he is talking.",
    pattern: "Says “It’s fine” and quietly lowers his expectations instead of admitting he is disappointed.",
    loves: "Gives people focused attention. Remembers small details, because he knows what it feels like when nobody does.",
    growth: "Learning to say what he needs without feeling embarrassed for having needs.",
    revealing_moment:
      "His father calls after weeks. Reyansh’s face lights up. It is a practical question. He answers, hangs up, and goes back to studying.",
    portrait_url: null,
    sort_order: 1,
    published: true,
  },
  {
    id: "leon",
    slug: "leon",
    name: "Leon",
    epithet: "Built, flirtatious, and the first to notice when someone is being made small.",
    wound_title: "Nobody gets to make me feel that small again.",
    connection:
      "He was bullied when he was younger. The gym gave him strength, confidence, and a control he did not have then. The spoilt, flirtatious side sits next to a real softness for anyone being mistreated.",
    hurts: "Public humiliation. Especially someone turning another person into entertainment for the group.",
    pattern: "Can escalate a situation, because backing down feels too much like being powerless again.",
    loves: "Steps in, pulls the outsider into the circle, and checks on them privately afterward.",
    growth: "Learning he can protect someone and still respect how they want the moment handled.",
    revealing_moment:
      "He is laughing at a party until he notices everyone filming a person who is visibly uncomfortable. His whole demeanour changes.",
    portrait_url: null,
    sort_order: 2,
    published: true,
  },
  {
    id: "sam",
    slug: "sam",
    name: "SAM",
    epithet: "Rich, lonely, and completely himself with animals.",
    wound_title: "I’m never sure whether they came for me.",
    connection:
      "He can get almost anything, and he has little confidence that people would choose his company without the lifestyle attached. Showing off is his awkward way of making himself worth staying for. With animals he is patient, attentive, and unselfconscious. The pets can be unusual. The care is sincere.",
    hurts: "Friends who only call for access, a favour, or money.",
    pattern: "Keeps offering expensive things, then feels hurt when the relationship starts to revolve around them.",
    loves: "Generously, and usually too much. He remembers what people like and goes overboard trying to delight them.",
    growth: "Giving people a chance to choose an ordinary evening with him.",
    revealing_moment:
      "After a packed party at his place, he sits on the floor feeding an animal and quietly tells it how the night went.",
    portrait_url: null,
    sort_order: 3,
    published: true,
  },
  {
    id: "lisa",
    slug: "lisa",
    name: "Lisa",
    epithet: "Chaotic, exact, and on a mission to become impossible to dismiss.",
    wound_title: "One day, they’ll have to take me seriously.",
    connection:
      "She has been underestimated while delivering good work. People mistake the aesthetic and the chaos for incompetence. She is determined to succeed without flattening herself into their idea of a serious businesswoman. Best businesswoman in the world is her own enormous, completely sincere ambition.",
    hurts: "Being patronised, having her expertise skipped, or watching someone else take credit for her work.",
    pattern: "Treats an ordinary setback as proof she still has not earned respect. Overworks, and struggles to hand anything off.",
    loves: "Takes her friends’ ambitions seriously and helps them make concrete progress.",
    growth: "Building a business she actually wants to run, with goals that belong to her.",
    revealing_moment:
      "She wins a major client, celebrates for ten seconds, then checks which competitor is still ahead of her.",
    portrait_url: null,
    sort_order: 4,
    published: true,
  },
  {
    id: "kathy",
    slug: "kathy",
    name: "Kathy",
    epithet: "Publicly certain. Tired of being explained by people who do not live her life.",
    wound_title: "Everyone has an opinion about a life they don’t live.",
    connection:
      "Her clothes, parties, career, beliefs, and what she posts attract constant commentary. Online she decides how she appears. Calls home are harder to control. The arguments with her parents repeat: the parties, the clothes, a career that does not look like a job they can explain, and the things she puts online. She goes into those calls already braced.",
    hurts: "Concern delivered as shame, especially in front of other people.",
    pattern: "Sometimes hears the criticism before the sentence is finished, and ends a conversation that might have gone differently.",
    loves: "Makes people feel accepted, and defends their right to choose their own life.",
    growth: "Clear boundaries, and a clearer sense of which relationships still have room for an honest conversation.",
    revealing_moment:
      "She posts a carefree party story, then spends twenty minutes typing and deleting a reply to her mother.",
    portrait_url: null,
    sort_order: 5,
    published: true,
  },
  {
    id: "savvana",
    slug: "savvana",
    name: "Savvana",
    epithet: "Sure of her own mind, and still rehearsing how to tell her family.",
    wound_title: "I’m trusted with everything except my own life.",
    connection:
      "Her family is loving, wealthy, and deeply protective. The support arrives with rules about where she goes, whom she sees, and what her future should look like. She looks confident because she knows her own mind. She has had much less practice deciding without first imagining their response.",
    hurts: "Someone making arrangements for her without asking, or treating a choice as a phase she will grow out of.",
    pattern: "Hides harmless things to avoid the negotiation. Sometimes commits to a choice mainly because someone tried to forbid it.",
    loves: "Gives people space, and treats their privacy as obvious.",
    growth: "Owning her decisions, including the inconvenient consequences.",
    revealing_moment:
      "She handles an uncomfortable room without effort, then steps outside to rehearse what she will tell her family about where she is.",
    portrait_url: null,
    sort_order: 6,
    published: true,
  },
];
