-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

-- 1. Saved Studio projects (each user sees only their own)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default 'Untitled project' check (char_length(title) <= 80),
  blocks jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.projects enable row level security;
drop policy if exists "own projects" on public.projects;
create policy "own projects" on public.projects
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. Premium waitlist (anyone can join, nobody can read it from the website)
create table if not exists public.waitlist (
  id bigint generated always as identity primary key,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  interest text check (char_length(interest) <= 80),
  created_at timestamptz not null default now()
);
create unique index if not exists waitlist_email_key on public.waitlist (lower(email));
alter table public.waitlist enable row level security;
drop policy if exists "anyone can join waitlist" on public.waitlist;
create policy "anyone can join waitlist" on public.waitlist
  for insert to anon, authenticated with check (true);
-- View signups in the dashboard: Table Editor -> waitlist.
