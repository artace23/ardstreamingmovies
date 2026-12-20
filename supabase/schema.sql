-- ArdStreaming optional accounts: one table for "My List" and watch history.
-- Run once in the Supabase SQL editor. Row Level Security keeps each user's rows private.
create table if not exists public.library_items (
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('list', 'history')),
  media_type  text not null check (media_type in ('movie', 'tv')),
  tmdb_id     integer not null,
  title       text not null,
  poster_path text,
  year        text,
  rating      numeric,
  season      integer,
  episode     integer,
  updated_at  timestamptz not null default now(),
  primary key (user_id, kind, media_type, tmdb_id)
);

alter table public.library_items enable row level security;

create policy "Users read their own library"
  on public.library_items for select using (auth.uid() = user_id);
create policy "Users add to their own library"
  on public.library_items for insert with check (auth.uid() = user_id);
create policy "Users update their own library"
  on public.library_items for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete from their own library"
  on public.library_items for delete using (auth.uid() = user_id);
