-- WARNING: anon users can read, change, and delete every row.
-- The current in-page edit password does not secure these database policies.
-- Use Supabase Auth and restrict these policies before using sensitive data.
create table if not exists public.strategy_plan_data (
  path text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.strategy_plan_data enable row level security;

grant select, insert, update, delete on public.strategy_plan_data to anon, authenticated;

drop policy if exists "Public can read strategy plan" on public.strategy_plan_data;
create policy "Public can read strategy plan"
  on public.strategy_plan_data for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can insert strategy plan data" on public.strategy_plan_data;
create policy "Public can insert strategy plan data"
  on public.strategy_plan_data for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Public can update strategy plan data" on public.strategy_plan_data;
create policy "Public can update strategy plan data"
  on public.strategy_plan_data for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Public can delete strategy plan data" on public.strategy_plan_data;
create policy "Public can delete strategy plan data"
  on public.strategy_plan_data for delete
  to anon, authenticated
  using (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'strategy_plan_data'
  ) then
    execute 'alter publication supabase_realtime add table public.strategy_plan_data';
  end if;
end
$$;

notify pgrst, 'reload schema';
