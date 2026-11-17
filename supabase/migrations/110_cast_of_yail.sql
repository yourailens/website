-- ============================================================
-- 110 · The Cast of YAIL
-- Bangalore AI sitcom: show copy, cast, episodes, spec ads.
-- Run this in the Supabase SQL editor.
-- Safe to re-run. Existing edits are kept (inserts do nothing on conflict).
-- Portraits and episode media start empty. Upload them from /admin/cast-of-yail.
-- ============================================================

create table if not exists public.coyail_show (
  id         int         primary key default 1 check (id = 1),
  title      text        not null default 'The Cast of YAIL',
  tagline    text        not null default '',
  logline    text        not null default '',
  setting    text        not null default '',
  backstory  text        not null default '',
  plot       text        not null default '',
  logo_url   text        not null default '/images/COYAIL.png',
  updated_at timestamptz not null default now()
);

create table if not exists public.coyail_people (
  id               uuid        primary key default gen_random_uuid(),
  slug             text        not null unique,
  name             text        not null,
  epithet          text        not null default '',
  wound_title      text        not null default '',
  connection       text        not null default '',
  hurts            text        not null default '',
  pattern          text        not null default '',
  loves            text        not null default '',
  growth           text        not null default '',
  revealing_moment text        not null default '',
  portrait_url     text,
  sort_order       integer     not null default 0,
  published        boolean     not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint coyail_people_slug_format check (slug ~ '^[a-z0-9]([a-z0-9\-]*[a-z0-9])?$')
);

create table if not exists public.coyail_episodes (
  id             uuid        primary key default gen_random_uuid(),
  slug           text        not null unique,
  title          text        not null,
  synopsis       text        not null default '',
  episode_no     integer     not null default 1,
  kind           text        not null default 'episode'
                             check (kind in ('episode', 'spec_ad')),
  brand_name     text        not null default '',
  brand_logo_url text,
  media_url      text,
  poster_url     text,
  media_type     text        check (media_type is null or media_type in ('video', 'image')),
  sort_order     integer     not null default 0,
  published      boolean     not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint coyail_episodes_slug_format check (slug ~ '^[a-z0-9]([a-z0-9\-]*[a-z0-9])?$')
);

create or replace function public.coyail_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists coyail_show_updated_at on public.coyail_show;
create trigger coyail_show_updated_at
  before update on public.coyail_show
  for each row execute procedure public.coyail_set_updated_at();

drop trigger if exists coyail_people_updated_at on public.coyail_people;
create trigger coyail_people_updated_at
  before update on public.coyail_people
  for each row execute procedure public.coyail_set_updated_at();

drop trigger if exists coyail_episodes_updated_at on public.coyail_episodes;
create trigger coyail_episodes_updated_at
  before update on public.coyail_episodes
  for each row execute procedure public.coyail_set_updated_at();

alter table public.coyail_show enable row level security;
alter table public.coyail_people enable row level security;
alter table public.coyail_episodes enable row level security;

drop policy if exists "coyail_show_public_read" on public.coyail_show;
create policy "coyail_show_public_read"
  on public.coyail_show for select using (true);

drop policy if exists "coyail_people_public_read" on public.coyail_people;
create policy "coyail_people_public_read"
  on public.coyail_people for select using (published = true);

drop policy if exists "coyail_episodes_public_read" on public.coyail_episodes;
create policy "coyail_episodes_public_read"
  on public.coyail_episodes for select using (published = true);

drop policy if exists "coyail_show_service_all" on public.coyail_show;
create policy "coyail_show_service_all"
  on public.coyail_show for all using (true) with check (true);

drop policy if exists "coyail_people_service_all" on public.coyail_people;
create policy "coyail_people_service_all"
  on public.coyail_people for all using (true) with check (true);

drop policy if exists "coyail_episodes_service_all" on public.coyail_episodes;
create policy "coyail_episodes_service_all"
  on public.coyail_episodes for all using (true) with check (true);

grant select on public.coyail_show to anon, authenticated;
grant select on public.coyail_people to anon, authenticated;
grant select on public.coyail_episodes to anon, authenticated;
grant all on public.coyail_show to service_role;
grant all on public.coyail_people to service_role;
grant all on public.coyail_episodes to service_role;

insert into public.coyail_show (id, title, tagline, logline, setting, backstory, plot, logo_url)
values (
  1,
  'The Cast of YAIL',
  'An AI sitcom. Bangalore.',
  'Six people, one floor, and the habits that keep them from asking for what they want.',
  'Bangalore',
  $coyail$They did not plan to become a group. Reyansh needed a quiet table. Leon needed a room that was not the gym. SAM had a spare floor and more animals than company. Lisa was already running the place like a company nobody had hired her to run. Kathy came for one party. Savvana told her family she was visiting a friend. The city is loud. The floor above the cafe is where the week actually happens.$coyail$,
  $coyail$Each episode is one Bangalore evening that gets slightly out of hand. A plan is cancelled. Someone films a moment they should not. Someone pays for the whole table and then wonders who would have stayed anyway. Lisa is already three steps ahead of a client who still will not say her name right. Kathy's mother is typing. Savvana is outside, rehearsing the version of the night she can take home. SAM wants the room to choose him. Savvana wants the room to let her choose. Some evenings are spec ads: a brand walks in and has to survive the group. The logo stays on the episode.$coyail$,
  '/images/COYAIL.png'
)
on conflict (id) do nothing;

insert into public.coyail_people (
  slug, name, epithet, wound_title, connection, hurts, pattern, loves, growth, revealing_moment, portrait_url, sort_order, published
) values
(
  'reyansh',
  'Reyansh',
  'Smart, studious, and hard to disappoint out loud.',
  'He provided for me. He barely knew me.',
  $coyail$His father was around, and financially dependable, but rarely gave him time, attention, or real curiosity. Being smart and studious began as a way to earn that attention. Eventually he stopped showing how much it mattered.$coyail$,
  'Someone cancelling plans, forgetting something important, or checking their phone while he is talking.',
  $coyail$Says "It's fine" and quietly lowers his expectations instead of admitting he is disappointed.$coyail$,
  'Gives people focused attention. Remembers small details, because he knows what it feels like when nobody does.',
  'Learning to say what he needs without feeling embarrassed for having needs.',
  'His father calls after weeks. Reyansh''s face lights up. It is a practical question. He answers, hangs up, and goes back to studying.',
  null, 1, true
),
(
  'leon',
  'Leon',
  'Built, flirtatious, and the first to notice when someone is being made small.',
  'Nobody gets to make me feel that small again.',
  $coyail$He was bullied when he was younger. The gym gave him strength, confidence, and a control he did not have then. The spoilt, flirtatious side sits next to a real softness for anyone being mistreated.$coyail$,
  'Public humiliation. Especially someone turning another person into entertainment for the group.',
  'Can escalate a situation, because backing down feels too much like being powerless again.',
  'Steps in, pulls the outsider into the circle, and checks on them privately afterward.',
  'Learning he can protect someone and still respect how they want the moment handled.',
  'He is laughing at a party until he notices everyone filming a person who is visibly uncomfortable. His whole demeanour changes.',
  null, 2, true
),
(
  'sam',
  'SAM',
  'Rich, lonely, and completely himself with animals.',
  'I''m never sure whether they came for me.',
  $coyail$He can get almost anything, and he has little confidence that people would choose his company without the lifestyle attached. Showing off is his awkward way of making himself worth staying for. With animals he is patient, attentive, and unselfconscious. The pets can be unusual. The care is sincere.$coyail$,
  'Friends who only call for access, a favour, or money.',
  'Keeps offering expensive things, then feels hurt when the relationship starts to revolve around them.',
  'Generously, and usually too much. He remembers what people like and goes overboard trying to delight them.',
  'Giving people a chance to choose an ordinary evening with him.',
  'After a packed party at his place, he sits on the floor feeding an animal and quietly tells it how the night went.',
  null, 3, true
),
(
  'lisa',
  'Lisa',
  'Chaotic, exact, and on a mission to become impossible to dismiss.',
  'One day, they''ll have to take me seriously.',
  $coyail$She has been underestimated while delivering good work. People mistake the aesthetic and the chaos for incompetence. She is determined to succeed without flattening herself into their idea of a serious businesswoman. Best businesswoman in the world is her own enormous, completely sincere ambition.$coyail$,
  'Being patronised, having her expertise skipped, or watching someone else take credit for her work.',
  'Treats an ordinary setback as proof she still has not earned respect. Overworks, and struggles to hand anything off.',
  'Takes her friends'' ambitions seriously and helps them make concrete progress.',
  'Building a business she actually wants to run, with goals that belong to her.',
  'She wins a major client, celebrates for ten seconds, then checks which competitor is still ahead of her.',
  null, 4, true
),
(
  'kathy',
  'Kathy',
  'Publicly certain. Tired of being explained by people who do not live her life.',
  'Everyone has an opinion about a life they don''t live.',
  $coyail$Her clothes, parties, career, beliefs, and what she posts attract constant commentary. Online she decides how she appears. Calls home are harder to control. The arguments with her parents repeat: the parties, the clothes, a career that does not look like a job they can explain, and the things she puts online. She goes into those calls already braced.$coyail$,
  'Concern delivered as shame, especially in front of other people.',
  'Sometimes hears the criticism before the sentence is finished, and ends a conversation that might have gone differently.',
  'Makes people feel accepted, and defends their right to choose their own life.',
  'Clear boundaries, and a clearer sense of which relationships still have room for an honest conversation.',
  'She posts a carefree party story, then spends twenty minutes typing and deleting a reply to her mother.',
  null, 5, true
),
(
  'savvana',
  'Savvana',
  'Sure of her own mind, and still rehearsing how to tell her family.',
  'I''m trusted with everything except my own life.',
  $coyail$Her family is loving, wealthy, and deeply protective. The support arrives with rules about where she goes, whom she sees, and what her future should look like. She looks confident because she knows her own mind. She has had much less practice deciding without first imagining their response.$coyail$,
  'Someone making arrangements for her without asking, or treating a choice as a phase she will grow out of.',
  'Hides harmless things to avoid the negotiation. Sometimes commits to a choice mainly because someone tried to forbid it.',
  'Gives people space, and treats their privacy as obvious.',
  'Owning her decisions, including the inconvenient consequences.',
  'She handles an uncomfortable room without effort, then steps outside to rehearse what she will tell her family about where she is.',
  null, 6, true
)
on conflict (slug) do nothing;
