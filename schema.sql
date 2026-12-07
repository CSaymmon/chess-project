-- Supabase > SQL Editor. Cada usuário enxerga e altera somente as próprias partidas.
create table if not exists public.games (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  white      text,
  black      text,
  result     text,      -- 1-0, 0-1, 1/2-1/2, *
  pgn        text not null,
  analysis   jsonb      -- cache da revisão do Stockfish
);
create index if not exists games_user_idx on public.games (user_id, created_at desc);

alter table public.games enable row level security;
create policy "own select" on public.games for select using (auth.uid() = user_id);
create policy "own insert" on public.games for insert with check (auth.uid() = user_id);
create policy "own update" on public.games for update using (auth.uid() = user_id);
create policy "own delete" on public.games for delete using (auth.uid() = user_id);
