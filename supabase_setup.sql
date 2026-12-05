-- ============================================================================
-- TURING LENS — SUPABASE DATABASE SETUP (LIVE LEADERBOARD + ADMIN PORTAL)
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Global Leaderboard (submitted final / host-ended scores)
create table if not exists public.leaderboard (
  id uuid primary key default gen_random_uuid(),
  callsign text not null,
  mode text not null default 'Squad Co-Op',
  score integer not null default 0 check (score >= 0),
  accuracy integer not null default 0 check (accuracy >= 0 and accuracy <= 100),
  streak integer not null default 0 check (streak >= 0),
  tier_cleared text not null default 'Tier 1: Obvious Glitches',
  elapsed_seconds integer not null default 0 check (elapsed_seconds >= 0),
  verified boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.leaderboard
  add column if not exists elapsed_seconds integer not null default 0;

create index if not exists leaderboard_score_idx
  on public.leaderboard (score desc, elapsed_seconds asc, created_at asc);

alter table public.leaderboard enable row level security;

drop policy if exists "Public leaderboard read" on public.leaderboard;
create policy "Public leaderboard read"
  on public.leaderboard for select to anon, authenticated using (true);

drop policy if exists "Public leaderboard insert" on public.leaderboard;
create policy "Public leaderboard insert"
  on public.leaderboard for insert to anon, authenticated
  with check (
    char_length(trim(callsign)) > 0
    and char_length(callsign) <= 40
    and score >= 0
    and accuracy >= 0
    and accuracy <= 100
  );

drop policy if exists "Admin leaderboard delete" on public.leaderboard;
create policy "Admin leaderboard delete"
  on public.leaderboard for delete to anon, authenticated using (true);

-- 2. Live Active Team Sessions (Admin Portal tracking)
create table if not exists public.active_sessions (
  id uuid primary key,
  team_name text not null,
  current_round integer not null default 1,
  total_rounds integer not null default 20,
  score integer not null default 0,
  correct_count integer not null default 0,
  streak integer not null default 0,
  status text not null default 'playing',
  elapsed_seconds integer not null default 0,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists active_sessions_updated_idx
  on public.active_sessions (updated_at desc);

alter table public.active_sessions enable row level security;

drop policy if exists "Public sessions read" on public.active_sessions;
create policy "Public sessions read"
  on public.active_sessions for select to anon, authenticated using (true);

drop policy if exists "Public sessions insert" on public.active_sessions;
create policy "Public sessions insert"
  on public.active_sessions for insert to anon, authenticated
  with check (char_length(trim(team_name)) > 0);

drop policy if exists "Public sessions update" on public.active_sessions;
create policy "Public sessions update"
  on public.active_sessions for update to anon, authenticated
  using (true) with check (true);

drop policy if exists "Public sessions delete" on public.active_sessions;
create policy "Public sessions delete"
  on public.active_sessions for delete to anon, authenticated using (true);

-- 3. Global Host Game Control (End Game for Everyone / Reset Event)
create table if not exists public.game_control (
  id integer primary key check (id = 1),
  is_ended boolean not null default false,
  ended_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into public.game_control (id, is_ended, ended_at, updated_at)
values (1, false, null, now())
on conflict (id) do nothing;

alter table public.game_control enable row level security;

drop policy if exists "Public control read" on public.game_control;
create policy "Public control read"
  on public.game_control for select to anon, authenticated using (true);

drop policy if exists "Public control insert" on public.game_control;
create policy "Public control insert"
  on public.game_control for insert to anon, authenticated
  with check (id = 1);

drop policy if exists "Public control update" on public.game_control;
create policy "Public control update"
  on public.game_control for update to anon, authenticated
  using (true) with check (true);

-- 4. Table-level Grants for anon & authenticated roles
grant usage on schema public to anon, authenticated;
grant select, insert, delete on public.leaderboard to anon, authenticated;
grant select, insert, update, delete on public.active_sessions to anon, authenticated;
grant select, insert, update on public.game_control to anon, authenticated;

-- 5. Enable Supabase Realtime on all 3 tables (safe re-run)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'leaderboard'
  ) then
    alter publication supabase_realtime add table public.leaderboard;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'active_sessions'
  ) then
    alter publication supabase_realtime add table public.active_sessions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'game_control'
  ) then
    alter publication supabase_realtime add table public.game_control;
  end if;
end $$;
