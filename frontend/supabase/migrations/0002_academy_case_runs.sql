-- Phase 2 SOC Center: one row per student per week, holding the ground-truth
-- run record the Case-Week<n>.ps1 plant writes on the pod, plus the hunt score.
-- The console grades the ten flags against this record, not against live KQL,
-- so a student's answers are checked against what Range actually planted.
--
-- All access is through the server-side service-role client
-- (src/lib/academy-case-runs.ts), so RLS is on with no policies: the anon and
-- authenticated keys can touch nothing here, only the server can.
-- Run this once in the Supabase SQL editor (or via the Supabase CLI/MCP).

create table if not exists public.academy_case_runs (
  user_id       uuid not null references auth.users (id) on delete cascade,
  week          smallint not null,
  variant       text,
  record        jsonb not null,
  score         smallint,
  flags_correct smallint,
  flags_total   smallint,
  completed_at  timestamptz,
  planted_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, week)
);

alter table public.academy_case_runs enable row level security;
