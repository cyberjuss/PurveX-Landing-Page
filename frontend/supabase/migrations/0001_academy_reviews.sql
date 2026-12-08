-- Student reviews that populate the landing-page "Reviews" section.
-- Writes and reads go through the server-side service-role client
-- (src/lib/academy-reviews.ts), so RLS is enabled with no policies: the
-- anon/authenticated keys can touch nothing here, only the server can.
-- Run this once in the Supabase SQL editor (or via the Supabase CLI/MCP).

create table if not exists public.academy_reviews (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null unique references auth.users (id) on delete cascade,
  display_name text not null,
  role         text,
  rating       smallint not null check (rating between 1 and 5),
  quote        text not null,
  published    boolean not null default true,
  hidden       boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- One student, one review (the server upserts on this).
-- The partial index serves the landing-page read: newest published, unhidden.
create index if not exists academy_reviews_public_idx
  on public.academy_reviews (created_at desc)
  where published and not hidden;

alter table public.academy_reviews enable row level security;
