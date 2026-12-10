-- ============================================================
-- 111 · Client work
-- One page per client: video checklist, additional work,
-- reference links, and prompts.
-- Prompts are withheld in the app unless the member is CEO.
-- Run in the Supabase SQL editor after 108_planner_task_priority.sql.
-- Safe to re-run.
-- Private: service role from /api/planner/* only. No public policies.
-- ============================================================

create table if not exists public.planner_clients (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  created_by  uuid        not null references public.planner_members(id) on delete restrict,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists planner_clients_name_idx
  on public.planner_clients (name);

create table if not exists public.planner_client_items (
  id          uuid        primary key default gen_random_uuid(),
  client_id   uuid        not null references public.planner_clients(id) on delete cascade,
  kind        text        not null check (kind in ('video', 'work')),
  title       text        not null,
  done        boolean     not null default false,
  created_by  uuid        not null references public.planner_members(id) on delete restrict,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists planner_client_items_client_idx
  on public.planner_client_items (client_id, kind, created_at);

create table if not exists public.planner_client_links (
  id          uuid        primary key default gen_random_uuid(),
  client_id   uuid        not null references public.planner_clients(id) on delete cascade,
  label       text        not null,
  url         text        not null,
  created_by  uuid        not null references public.planner_members(id) on delete restrict,
  created_at  timestamptz not null default now()
);

create index if not exists planner_client_links_client_idx
  on public.planner_client_links (client_id, created_at);

create table if not exists public.planner_client_prompt_groups (
  id          uuid        primary key default gen_random_uuid(),
  client_id   uuid        not null references public.planner_clients(id) on delete cascade,
  name        text        not null,
  created_at  timestamptz not null default now()
);

create index if not exists planner_client_prompt_groups_client_idx
  on public.planner_client_prompt_groups (client_id, created_at);

create table if not exists public.planner_client_prompts (
  id          uuid        primary key default gen_random_uuid(),
  client_id   uuid        not null references public.planner_clients(id) on delete cascade,
  group_id    uuid        references public.planner_client_prompt_groups(id) on delete set null,
  title       text        not null,
  category    text,
  body        text        not null,
  created_by  uuid        not null references public.planner_members(id) on delete restrict,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists planner_client_prompts_client_idx
  on public.planner_client_prompts (client_id, created_at);

drop trigger if exists planner_clients_updated_at on public.planner_clients;
create trigger planner_clients_updated_at
  before update on public.planner_clients
  for each row execute procedure public.planner_set_updated_at();

drop trigger if exists planner_client_items_updated_at on public.planner_client_items;
create trigger planner_client_items_updated_at
  before update on public.planner_client_items
  for each row execute procedure public.planner_set_updated_at();

drop trigger if exists planner_client_prompts_updated_at on public.planner_client_prompts;
create trigger planner_client_prompts_updated_at
  before update on public.planner_client_prompts
  for each row execute procedure public.planner_set_updated_at();

alter table public.planner_clients enable row level security;
alter table public.planner_client_items enable row level security;
alter table public.planner_client_links enable row level security;
alter table public.planner_client_prompt_groups enable row level security;
alter table public.planner_client_prompts enable row level security;

-- No public policies. Next.js reads and writes with the service role.
-- Prompt text is only returned to the CEO from the app.
