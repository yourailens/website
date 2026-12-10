-- ============================================================
-- 107 · On hold tasks, Vikas, finances locked to Sushmith + Sandy
-- Run in the Supabase SQL editor after 106_planner_task_completion.sql.
-- Safe to re-run.
--
-- Vikas clearance code (share privately): 291
-- ============================================================

do $$
declare
  r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'planner_tasks'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%status%'
  loop
    execute format('alter table public.planner_tasks drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.planner_tasks
  add constraint planner_tasks_status_check
  check (status in ('open', 'doing', 'done', 'blocked', 'on_hold'));

insert into public.planner_members (
  id, email, password_hash, display_name, slug, role_title, is_ceo, is_core, active
) values (
  'b1000001-0001-4001-8001-00000000000c',
  'vikas@planner.yourailens.studio',
  'scrypt:0bb7c0a113e50d77f9ffa863abd75a7b:0eb97c8802980a154e8d42d556782caab7720e9a54c4ba51877aa98e24468bd4bd6a448da2425e10f78d4bcda973a9592b76340c187c0679146e54d27cccab45',
  'Vikas',
  'vikas',
  'Agent',
  false,
  false,
  true
)
on conflict (email) do update set
  display_name  = excluded.display_name,
  slug          = excluded.slug,
  role_title    = excluded.role_title,
  is_ceo        = false,
  is_core       = false,
  active        = true,
  password_hash = excluded.password_hash,
  updated_at    = now();

-- Finances stay on is_core. Only Sushmith and Sandy keep it.
update public.planner_members
   set is_core = email in (
         'sushmith.thuluva@gmail.com',
         'sandy@planner.yourailens.studio'
       ),
       updated_at = now();
