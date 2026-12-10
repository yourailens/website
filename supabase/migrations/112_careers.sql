-- ============================================================
-- 112 · Careers
-- Careers page copy (singleton) and job openings.
-- Run this in the Supabase SQL editor. Safe to re-run.
-- No roles are seeded: add them from /admin/careers.
-- ============================================================

create table if not exists public.careers_page (
  id               int         primary key default 1 check (id = 1),
  eyebrow          text        not null default 'Careers',
  headline         text        not null default 'Make films with us.',
  intro            text        not null default '',
  video_url        text,
  video_poster_url text,
  video_caption    text        not null default '',
  culture_title    text        not null default 'How we work',
  culture_body     text        not null default '',
  "values"         jsonb       not null default '[]'::jsonb,
  hiring_steps     jsonb       not null default '[]'::jsonb,
  apply_email      text        not null default 'yourailensstudios@gmail.com',
  inclusion_note   text        not null default '',
  updated_at       timestamptz not null default now()
);

create table if not exists public.careers_roles (
  id               uuid        primary key default gen_random_uuid(),
  slug             text        not null unique,
  title            text        not null,
  department       text        not null default '',
  focus            text        not null default '',
  location         text        not null default 'Bengaluru, India',
  employment_type  text        not null default 'Full-time',
  reports_to       text        not null default '',
  pay              text        not null default '',
  summary          text        not null default '',
  about            text        not null default '',
  responsibilities jsonb       not null default '[]'::jsonb,
  collaborators    jsonb       not null default '[]'::jsonb,
  you_own          text        not null default '',
  you_flag         text        not null default '',
  looking_for      text        not null default '',
  ai_fit           text        not null default '',
  success_measures text        not null default '',
  first_30_days    jsonb       not null default '[]'::jsonb,
  how_to_apply     text        not null default '',
  apply_url        text        not null default '',
  is_open          boolean     not null default true,
  published        boolean     not null default false,
  sort_order       integer     not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint careers_roles_slug_format check (slug ~ '^[a-z0-9]([a-z0-9\-]*[a-z0-9])?$')
);

create or replace function public.careers_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists careers_page_updated_at on public.careers_page;
create trigger careers_page_updated_at
  before update on public.careers_page
  for each row execute procedure public.careers_set_updated_at();

drop trigger if exists careers_roles_updated_at on public.careers_roles;
create trigger careers_roles_updated_at
  before update on public.careers_roles
  for each row execute procedure public.careers_set_updated_at();

alter table public.careers_page enable row level security;
alter table public.careers_roles enable row level security;

drop policy if exists "careers_page_public_read" on public.careers_page;
create policy "careers_page_public_read"
  on public.careers_page for select using (true);

drop policy if exists "careers_roles_public_read" on public.careers_roles;
create policy "careers_roles_public_read"
  on public.careers_roles for select using (published = true);

grant select on public.careers_page to anon, authenticated;
grant select on public.careers_roles to anon, authenticated;
grant all on public.careers_page to service_role;
grant all on public.careers_roles to service_role;

insert into public.careers_page (id) values (1) on conflict (id) do nothing;
