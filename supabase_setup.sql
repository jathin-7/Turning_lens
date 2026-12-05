-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.leaderboard (
  id uuid primary key default gen_random_uuid(),
  callsign text not null,
  mode text not null default 'Squad Co-Op',
  score integer not null default 0 check (score >= 0),
  accuracy integer not null default 0 check (accuracy >= 0 and accuracy <= 100),
  streak integer not null default 1 check (streak >= 0),
  tier_cleared text not null default 'Tier 1: Obvious Glitches',
  verified boolean not null default true,
  created_at timestamptz not null default now()
);

-- Fast descending ranking index
create index if not exists leaderboard_score_idx
  on public.leaderboard (score desc, created_at asc);

-- Enable Row Level Security (RLS)
alter table public.leaderboard enable row level security;

-- Allow anyone playing the game to view leaderboard scores
create policy "Public leaderboard read"
  on public.leaderboard
  for select
  to anon, authenticated
  using (true);

-- Allow players to submit new scores (no update/delete allowed)
create policy "Public leaderboard insert"
  on public.leaderboard
  for insert
  to anon, authenticated
  with check (
    char_length(trim(callsign)) > 0
    and char_length(callsign) <= 40
    and score >= 0
    and accuracy >= 0
    and accuracy <= 100
  );

-- Enable live Realtime updates for the leaderboard table
alter publication supabase_realtime add table public.leaderboard;
