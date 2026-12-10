-- ============================================================
-- 108 · Task priority (high, medium, low)
-- Run in the Supabase SQL editor after 107_planner_on_hold_and_team.sql.
-- Safe to re-run.
-- ============================================================

alter table public.planner_tasks
  add column if not exists priority text not null default 'medium';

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
      and pg_get_constraintdef(con.oid) ilike '%priority%'
  loop
    execute format('alter table public.planner_tasks drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.planner_tasks
  add constraint planner_tasks_priority_check
  check (priority in ('high', 'medium', 'low'));

update public.planner_tasks
   set priority = 'medium'
 where priority is null
    or priority not in ('high', 'medium', 'low');
