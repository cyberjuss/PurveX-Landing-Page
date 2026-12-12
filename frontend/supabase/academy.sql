-- Academy student progress and PurveX Coach usage, one row per Supabase
-- Auth account. Run in the Supabase SQL editor. The Next.js server writes
-- with the service role; students can only read their own rows.

create table if not exists public.academy_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  results jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- UI progress that is not a mission score: week completions, quiz passes, labs
-- done, last stop, and one-time onboarding flags (lab briefing, etc.). Lives in
-- its own column of the same row, so a new browser or device restores a
-- student's place once they sign in. Added after launch, so it runs as an alter.
alter table public.academy_progress
  add column if not exists portal jsonb not null default '{}'::jsonb;

create table if not exists public.academy_coach_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Coach questions per browser lab per day, so one lab cannot use up the day.
create table if not exists public.academy_lab_coach_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  lab text not null,
  count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, day, lab)
);

-- One connection key per student, embedded in their downloaded
-- Build-Environment.ps1. Only the SHA-256 of the key is stored.
create table if not exists public.academy_mcp_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

-- Latest Active Directory lab snapshot per student, uploaded at the end of
-- each Build-Environment.ps1 run. Each upload replaces the previous one.
create table if not exists public.academy_lab_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  snapshot jsonb not null,
  captured_at timestamptz not null,
  uploaded_at timestamptz not null default now()
);

alter table public.academy_lab_state enable row level security;

drop policy if exists "Students read their own lab state" on public.academy_lab_state;
create policy "Students read their own lab state"
  on public.academy_lab_state for select
  using (auth.uid() = user_id);

alter table public.academy_progress enable row level security;
alter table public.academy_coach_usage enable row level security;
alter table public.academy_lab_coach_usage enable row level security;
alter table public.academy_mcp_keys enable row level security;

drop policy if exists "Students read their own academy progress" on public.academy_progress;
create policy "Students read their own academy progress"
  on public.academy_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Students read their own coach usage" on public.academy_coach_usage;
create policy "Students read their own coach usage"
  on public.academy_coach_usage for select
  using (auth.uid() = user_id);


-- Daily and timed drills. One row per finished drill; the daily drill uses
-- drill_id "daily-YYYY-MM-DD" so it can only be recorded once a day.
create table if not exists public.academy_drill_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  drill_id text not null,
  day date not null,
  mode text not null,
  correct integer not null default 0,
  total integer not null default 0,
  seconds integer not null default 0,
  misses jsonb not null default '[]'::jsonb,
  level integer not null default 1,
  detail jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, drill_id)
);

alter table public.academy_drill_log enable row level security;

drop policy if exists "Students read their own drill log" on public.academy_drill_log;
create policy "Students read their own drill log"
  on public.academy_drill_log for select
  using (auth.uid() = user_id);

-- The AI-written daily scenario, stored as an encrypted token so the same
-- question returns all day and the answer is never readable here.
create table if not exists public.academy_drill_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  kind text not null default 'daily',
  token text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day, kind)
);

alter table public.academy_drill_daily enable row level security;

-- Difficulty levels, per-question detail, the weekly CTF, and results
-- recorded by Coach. Safe to run on a database that already has the tables.
alter table public.academy_drill_log add column if not exists level integer not null default 1;
alter table public.academy_drill_log add column if not exists detail jsonb not null default '[]'::jsonb;
alter table public.academy_drill_log drop constraint if exists academy_drill_log_mode_check;
alter table public.academy_drill_log add constraint academy_drill_log_mode_check check (mode in ('daily', 'timed', 'ctf', 'coach', 'shift'));

alter table public.academy_drill_daily add column if not exists kind text not null default 'daily';
alter table public.academy_drill_daily drop constraint if exists academy_drill_daily_pkey;
alter table public.academy_drill_daily add primary key (user_id, day, kind);

-- Removed: an earlier draft queued jobs for the student's domain controller. Drills
-- now read the student's real lab and Security log instead. Safe to run:
drop table if exists public.academy_lab_jobs;

-- Live lab verification and faster sync. A student starts a challenge, plants the
-- code in their lab, and the next snapshot proves the lab is live. While a
-- challenge or a lab check is open, the lab script syncs about every minute.
alter table public.academy_lab_state add column if not exists live_until timestamptz;
alter table public.academy_lab_state add column if not exists challenge_code text;
alter table public.academy_lab_state add column if not exists challenge_at timestamptz;
alter table public.academy_lab_state add column if not exists verified_at timestamptz;

-- The intake every student fills in before starting: certifications
-- (Security+, CySA+), target roles, and where they are starting from. Coach,
-- the daily drill and the missions read it.
create table if not exists public.academy_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  certs jsonb not null,
  other_certs text not null default '',
  roles text[] not null,
  start_level text not null check (start_level in ('new', 'some', 'working')),
  background text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.academy_profiles enable row level security;

drop policy if exists "Students read their own academy profile" on public.academy_profiles;
create policy "Students read their own academy profile"
  on public.academy_profiles for select
  using (auth.uid() = user_id);

-- What each target role involves, researched from current job postings and
-- public role guides. One row per role, shared by all students, refreshed
-- every 90 days. Written by the server only.
create table if not exists public.academy_role_briefs (
  role text primary key,
  brief jsonb not null,
  researched_at timestamptz not null default now()
);

alter table public.academy_role_briefs enable row level security;

-- Proof Profile: a student's public page of confirmed lab work, shared with
-- employers at /p/<slug>. One row per student. Nothing is public until
-- published is true. avatar_path points at the student's photo in the
-- proof-screenshots bucket. shots_on lists the lab work items (job ids) whose
-- screenshots the student switched on; each shows up to 5 screenshots.
create table if not exists public.academy_public_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  display_name text not null,
  published boolean not null default false,
  show_skills boolean not null default true,
  shots_on text[] not null default '{}',
  avatar_path text,
  resume_path text,
  contact_email text,
  linkedin_url text,
  github_url text,
  website_url text,
  location text,
  availability text,
  extra_certs jsonb not null default '[]'::jsonb,
  credential_id text not null unique,
  updated_at timestamptz not null default now()
);

-- Added after the first release: the student's profile photo.
alter table public.academy_public_profiles add column if not exists avatar_path text;
-- And the contact, availability and resume fields employers asked for.
alter table public.academy_public_profiles add column if not exists resume_path text;
alter table public.academy_public_profiles add column if not exists contact_email text;
alter table public.academy_public_profiles add column if not exists linkedin_url text;
alter table public.academy_public_profiles add column if not exists github_url text;
alter table public.academy_public_profiles add column if not exists website_url text;
-- A one-line professional summary the student writes for the top of their portfolio.
alter table public.academy_public_profiles add column if not exists headline text;
alter table public.academy_public_profiles add column if not exists location text;
alter table public.academy_public_profiles add column if not exists availability text;
alter table public.academy_public_profiles add column if not exists extra_certs jsonb not null default '[]'::jsonb;
-- Up to a few job ids the student stars as their top picks; shown first on the public page.
alter table public.academy_public_profiles add column if not exists shots_featured text[] not null default '{}';

alter table public.academy_public_profiles enable row level security;

drop policy if exists "Students read their own proof profile" on public.academy_public_profiles;
create policy "Students read their own proof profile"
  on public.academy_public_profiles for select
  using (auth.uid() = user_id);

-- Screenshots and profile files (PNG/JPEG photos and screenshots, PDF resumes;
-- each under 4 MB). Files live in this private bucket and are served by the app.
create table if not exists public.academy_profile_screenshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job text not null,
  path text not null,
  content_type text not null,
  caption text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists academy_profile_screenshots_user_job
  on public.academy_profile_screenshots (user_id, job);

alter table public.academy_profile_screenshots enable row level security;

drop policy if exists "Students read their own proof screenshots" on public.academy_profile_screenshots;
create policy "Students read their own proof screenshots"
  on public.academy_profile_screenshots for select
  using (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proof-screenshots', 'proof-screenshots', false, 4194304, array['image/png', 'image/jpeg', 'application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Verified challenge clips: a screen recording a student made of a challenge,
-- shown on their Proof Profile. The server only issues an upload once every
-- question in that challenge is solved (solves are recorded by the server
-- alone), and stamps the solve time on the row. One live clip per challenge.
-- The browser uploads straight to the private proof-clips bucket through a
-- signed URL, because a video is far over Vercel's 4.5 MB request limit.
-- status is 'pending' until the server confirms the file arrived.
create table if not exists public.academy_challenge_clips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge text not null,
  path text not null,
  size_bytes bigint not null,
  duration_sec integer not null default 0,
  recorded_at timestamptz,
  solved_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'ready')),
  poster_path text,
  created_at timestamptz not null default now()
);

-- The still frame a clip shows before it plays, captured when recording stops.
alter table public.academy_challenge_clips add column if not exists poster_path text;

create index if not exists academy_challenge_clips_user
  on public.academy_challenge_clips (user_id, challenge);

alter table public.academy_challenge_clips enable row level security;

drop policy if exists "Students read their own challenge clips" on public.academy_challenge_clips;
create policy "Students read their own challenge clips"
  on public.academy_challenge_clips for select
  using (auth.uid() = user_id);

-- 100 MB per clip, MP4 and WebM videos and their JPEG still frames. MP4 is the
-- recorder's first choice so the clip plays on Safari and iPhone; WebM is the
-- fallback. Without MP4 here the upload PUT is rejected with a 400. The project's
-- own storage upload limit (Dashboard, Storage, Settings) must be at least this
-- for the cap to apply.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proof-clips', 'proof-clips', false, 104857600, array['video/mp4', 'video/webm', 'image/jpeg'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Optional, self-reported work eligibility shown to employers.
alter table public.academy_public_profiles add column if not exists work_auth text;
alter table public.academy_public_profiles add column if not exists clearance text;

-- Where each student is in the Academy: the page, the tab, and the step inside
-- a browser lab. Reported by the page, read by Coach and the MCP server.
-- Written by the server only.
create table if not exists public.academy_activity (
  user_id uuid primary key references auth.users (id) on delete cascade,
  place jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.academy_activity enable row level security;

-- Classes: each has its own passcode and an instructor, who sees the class's
-- progress at /academy/instructor. A student joins by unlocking with the
-- class code, then signing in. Written by the server only.
create table if not exists public.academy_classes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9-]{6,40}$'),
  name text not null,
  instructor_email text not null,
  created_at timestamptz not null default now()
);

create index if not exists academy_classes_instructor on public.academy_classes (instructor_email);

create table if not exists public.academy_class_members (
  class_id uuid not null references public.academy_classes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  email text,
  name text,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

alter table public.academy_classes enable row level security;
alter table public.academy_class_members enable row level security;

-- Hosted labs: each student's own domain controller in AWS. The lab key is
-- separate from the MCP key, so starting a lab never disconnects Claude. It
-- can only upload lab snapshots. Only its hash is stored. The remote-desktop
-- password is encrypted with HOSTED_LAB_SECRET. Written by the server only.
create table if not exists public.academy_lab_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create table if not exists public.academy_hosted_labs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  instance_id text not null,
  password_enc text not null,
  stop_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A lab is now a pod of two machines: the domain controller above and an Ubuntu
-- server beside it. pod_slot decides which security group isolates the pair, and
-- the unique index is what stops two students sharing one group -- without it, a
-- race between two students pressing Start would let each reach the other's
-- domain controller. The columns are nullable so a pod built before the Ubuntu
-- server existed keeps working with only its domain controller.
alter table public.academy_hosted_labs add column if not exists linux_instance_id text;
alter table public.academy_hosted_labs add column if not exists linux_password_enc text;
alter table public.academy_hosted_labs add column if not exists pod_slot integer;
create unique index if not exists academy_hosted_labs_pod_slot_key
  on public.academy_hosted_labs (pod_slot) where pod_slot is not null;

-- An in-place reset's own progress (see HostedLabResetState / advanceReset),
-- stepped forward a little at a time by whichever request polls the lab
-- next rather than by one long-running call. Null means no reset is running.
-- Persisted because a plain in-memory flag does not reliably survive from
-- one serverless invocation to the next.
alter table public.academy_hosted_labs add column if not exists reset_state jsonb;

alter table public.academy_lab_keys enable row level security;
alter table public.academy_hosted_labs enable row level security;

-- The student's running Shift: a 15-minute incident-response tour in their own
-- lab. One row per student while it is on, replaced each shift and deleted when
-- graded (the result lands in academy_drill_log with mode 'shift'). Written by
-- the server only.
create table if not exists public.academy_shift (
  user_id uuid primary key references auth.users (id) on delete cascade,
  run jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.academy_shift enable row level security;

-- Shifts record their result in the drill log alongside the other modes.
alter table public.academy_drill_log drop constraint if exists academy_drill_log_mode_check;
alter table public.academy_drill_log add constraint academy_drill_log_mode_check check (mode in ('daily', 'timed', 'ctf', 'coach', 'shift'));

-- Help requests a student sends from Range when something is broken. Kept so
-- nothing is lost if the email fails, and to limit how many one student sends.
-- Written by the server only.
create table if not exists public.academy_help_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic text not null,
  message text not null,
  context jsonb not null default '{}'::jsonb,
  emailed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists academy_help_requests_user_created on public.academy_help_requests (user_id, created_at desc);
alter table public.academy_help_requests enable row level security;

-- A ledger so once-only emails (milestones like passing a lab) are never sent
-- twice. One row per (student, key). Written by the server only.
create table if not exists public.academy_email_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.academy_email_log enable row level security;

-- Lab hours spent per calendar month, against HOSTED_LAB_MONTHLY_HOURS. Its own
-- table rather than another row in academy_coach_usage, whose `day` is a real
-- date -- a month key written there would collide with the coach's own count on
-- the first of every month. Charged when a session starts, since a lab that is
-- never stopped cleanly would otherwise cost the hours and never record them.
-- Written by the server only; students read their own to see what is left.
create table if not exists public.academy_lab_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null,
  minutes integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

alter table public.academy_lab_usage enable row level security;

drop policy if exists "Students read their own lab usage" on public.academy_lab_usage;
create policy "Students read their own lab usage"
  on public.academy_lab_usage for select
  using (auth.uid() = user_id);

-- What a student has in progress that is not a scored result: lesson
-- checkmarks, quiz passes and answers, finished labs, where they stopped,
-- and what is typed into each challenge box. One row per student, so leaving
-- a page or switching device never loses an answer. Shape: src/lib/academy-saved.ts.
-- Written by the server only.
create table if not exists public.academy_saved (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.academy_saved enable row level security;

drop policy if exists "Students read their own saved work" on public.academy_saved;
create policy "Students read their own saved work"
  on public.academy_saved for select
  using (auth.uid() = user_id);

-- Charge and refund in one statement. The server used to read the month, add
-- its minutes and write the total back: a start and a refund landing in the
-- same second each wrote their own total and whichever arrived last won. The
-- clamp keeps a refund from pushing a month below zero, on the insert as well,
-- since the first thing a new month sees can be a refund.
create or replace function public.academy_add_lab_minutes(p_user uuid, p_month text, p_minutes integer)
returns integer
language sql
as $func$
  insert into public.academy_lab_usage (user_id, month, minutes, updated_at)
  values (p_user, p_month, greatest(0, p_minutes), now())
  on conflict (user_id, month) do update
    set minutes = greatest(0, academy_lab_usage.minutes + p_minutes),
        updated_at = now()
  returning minutes;
$func$;

-- Service role only: a student who could call this could grant themselves lab
-- hours. It runs as its caller, so the service role's own RLS bypass is what
-- lets it write, not the function.
revoke all on function public.academy_add_lab_minutes(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.academy_add_lab_minutes(uuid, text, integer) to service_role;

-- Thumbs up or down on a PurveX Coach reply (see lib/academy-coach-feedback.ts).
-- The exchange is stored next to the rating so a bad answer becomes a test
-- case: without the question and the reply, a count of thumbs-down says
-- something is wrong but never what. `tags` is a closed set the student picks
-- from; `note` is free text they typed, which is read by a human and never put
-- into a prompt.
--
-- Written by the server only, through the service-role key. The student's own
-- browser never writes here: it posts a sealed receipt to the feedback route,
-- which is what proves the reply being rated is one the Coach actually sent.
create table if not exists public.academy_coach_feedback (
  user_id uuid not null references auth.users (id) on delete cascade,
  turn_id text not null,
  rating text not null check (rating in ('up', 'down')),
  tags text[] not null default '{}',
  note text,
  question text,
  reply text,
  model text,
  mode text,
  lab text,
  created_at timestamptz not null default now(),
  primary key (user_id, turn_id)
);

-- The review query is "worst first, newest first", so index what it filters on.
create index if not exists academy_coach_feedback_rating_created
  on public.academy_coach_feedback (rating, created_at desc);
-- The correction line reads one student's recent rows on every coach turn.
create index if not exists academy_coach_feedback_user_created
  on public.academy_coach_feedback (user_id, created_at desc);

-- RLS on with no anon/authenticated policy: service-role only, same as the
-- rest of this file. Students rate through the API, never by writing a row.
alter table public.academy_coach_feedback enable row level security;

-- Claim one Coach question, cap and all, in a single statement.
--
-- The server used to read the day's count, compare it to the cap, call the
-- model, and then write count + 1. The model call sits in the middle of that,
-- so every request sent at once read the same number, every one passed the
-- cap, and every one wrote the same total back. The cap was a suggestion, and
-- the bill was not.
--
-- The conflict target takes a row lock, so concurrent claims queue behind each
-- other rather than racing. When the WHERE fails the update is skipped, the
-- statement returns no row, and the function returns null: that is "no, you
-- are at the cap", and it is the same answer whether one request asked or two
-- hundred did.
--
-- The cap is passed in rather than stored, because it is the base allowance
-- plus whatever drills earned today, and that belongs with the code that
-- knows about drills.
create or replace function public.academy_claim_coach_question(p_user uuid, p_day date, p_limit integer)
returns integer
language plpgsql
as $func$
declare
  v_count integer;
begin
  if p_limit <= 0 then
    return null;
  end if;
  insert into public.academy_coach_usage (user_id, day, count, updated_at)
  values (p_user, p_day, 1, now())
  on conflict (user_id, day) do update
    set count = academy_coach_usage.count + 1,
        updated_at = now()
    where academy_coach_usage.count < p_limit
  returning count into v_count;
  return v_count;
end;
$func$;

-- Hand a claimed question back when the model call failed. A student should not
-- lose a question to our outage. Floored at zero, so a stray release cannot
-- mint questions.
create or replace function public.academy_release_coach_question(p_user uuid, p_day date)
returns integer
language sql
as $func$
  update public.academy_coach_usage
    set count = greatest(0, count - 1),
        updated_at = now()
  where user_id = p_user and day = p_day
  returning count;
$func$;

-- The same pair for the per-lab cap, which exists so one browser lab cannot
-- spend the whole day's allowance.
create or replace function public.academy_claim_lab_coach_question(p_user uuid, p_day date, p_lab text, p_limit integer)
returns integer
language plpgsql
as $func$
declare
  v_count integer;
begin
  if p_limit <= 0 then
    return null;
  end if;
  insert into public.academy_lab_coach_usage (user_id, day, lab, count, updated_at)
  values (p_user, p_day, p_lab, 1, now())
  on conflict (user_id, day, lab) do update
    set count = academy_lab_coach_usage.count + 1,
        updated_at = now()
    where academy_lab_coach_usage.count < p_limit
  returning count into v_count;
  return v_count;
end;
$func$;

create or replace function public.academy_release_lab_coach_question(p_user uuid, p_day date, p_lab text)
returns integer
language sql
as $func$
  update public.academy_lab_coach_usage
    set count = greatest(0, count - 1),
        updated_at = now()
  where user_id = p_user and day = p_day and lab = p_lab
  returning count;
$func$;

-- Service role only, like academy_add_lab_minutes: a student who could call
-- the release functions could hand themselves back every question they spent.
revoke all on function public.academy_claim_coach_question(uuid, date, integer) from public, anon, authenticated;
revoke all on function public.academy_release_coach_question(uuid, date) from public, anon, authenticated;
revoke all on function public.academy_claim_lab_coach_question(uuid, date, text, integer) from public, anon, authenticated;
revoke all on function public.academy_release_lab_coach_question(uuid, date, text) from public, anon, authenticated;
grant execute on function public.academy_claim_coach_question(uuid, date, integer) to service_role;
grant execute on function public.academy_release_coach_question(uuid, date) to service_role;
grant execute on function public.academy_claim_lab_coach_question(uuid, date, text, integer) to service_role;
grant execute on function public.academy_release_lab_coach_question(uuid, date, text) to service_role;

-- Students who asked to be emailed when a coming-soon phase opens. One row per
-- student per phase. Written by the server only; notified_at is set by
-- scripts/notify-phase.mjs once the launch email has gone out.
create table if not exists public.academy_phase_interest (
  user_id uuid not null references auth.users (id) on delete cascade,
  phase text not null,
  email text not null,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  primary key (user_id, phase)
);

alter table public.academy_phase_interest enable row level security;

drop policy if exists "Students read their own phase interest" on public.academy_phase_interest;
create policy "Students read their own phase interest"
  on public.academy_phase_interest for select
  using (auth.uid() = user_id);

-- The intake's newer answers (timeline, hours, what they have done, the
-- quick check, their machine, how they like help, notes). One jsonb column so
-- new questions never need a migration. Coach reads it.
alter table public.academy_profiles add column if not exists extras jsonb not null default '{}'::jsonb;

-- What PurveX Coach has learned about a student, kept between conversations:
-- misconceptions, strengths, what works when teaching them, their situation,
-- plans, and where the last conversation stopped. One row per student, a
-- capped jsonb list of one-line notes. Coach writes it through its remember
-- and forget tools (src/lib/academy-coach-memory.ts). Written by the server
-- only; the student can read their own row.
create table if not exists public.academy_coach_memory (
  user_id uuid primary key references auth.users (id) on delete cascade,
  notes jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.academy_coach_memory enable row level security;

drop policy if exists "Students read their own coach memory" on public.academy_coach_memory;
create policy "Students read their own coach memory"
  on public.academy_coach_memory for select
  using (auth.uid() = user_id);

-- Captured errors: client (JS, CSP, render boundary) and server, written only by
-- the service role via the error log. RLS on with no policy keeps it server-only.
create table if not exists public.error_log (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  source text not null,
  message text,
  stack text,
  url text,
  user_agent text,
  context jsonb
);
create index if not exists error_log_at on public.error_log (at desc);
create index if not exists error_log_source_at on public.error_log (source, at desc);
alter table public.error_log enable row level security;

-- Failed sign-in attempts, keyed by the email typed rather than a user id --
-- a wrong password never resolves to one, and a spray against addresses that
-- do not exist should not get an easier ride than one against real accounts.
-- Server-only (/api/login); RLS is on with no policy so even the anon key
-- cannot read or write it, only the service role used there.
create table if not exists public.academy_login_attempts (
  email text primary key,
  fail_count integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.academy_login_attempts enable row level security;

-- Current lock, or null. A plain read: nothing here needs a row lock.
create or replace function public.academy_login_locked(p_email text)
returns timestamptz
language sql
stable
as $func$
  select locked_until
  from public.academy_login_attempts
  where email = p_email and locked_until > now();
$func$;

-- Records one failed attempt and locks the address once p_max is reached.
-- Returns the new locked_until (or null if still under the cap). The upsert's
-- conflict target takes a row lock, so attempts arriving together queue
-- behind each other instead of racing the count.
--
-- A lock that has already run out starts the count over at this attempt,
-- rather than counting it against whatever was left over from before --
-- otherwise someone who served their fifteen minutes gets relocked on their
-- very next try, by a count that was never reset.
create or replace function public.academy_login_fail(p_email text, p_max integer, p_lock_minutes integer)
returns timestamptz
language plpgsql
as $func$
declare
  v_count integer;
  v_locked_until timestamptz;
begin
  insert into public.academy_login_attempts (email, fail_count, updated_at)
  values (p_email, 1, now())
  on conflict (email) do update
    set fail_count = case
          when academy_login_attempts.locked_until is not null and academy_login_attempts.locked_until <= now()
            then 1
          else academy_login_attempts.fail_count + 1
        end,
        locked_until = case
          when academy_login_attempts.locked_until is not null and academy_login_attempts.locked_until <= now()
            then null
          else academy_login_attempts.locked_until
        end,
        updated_at = now()
  returning fail_count into v_count;

  if v_count >= p_max then
    v_locked_until := now() + make_interval(mins => p_lock_minutes);
    update public.academy_login_attempts
      set locked_until = v_locked_until
      where email = p_email;
    return v_locked_until;
  end if;
  return null;
end;
$func$;

-- A correct password clears the slate, locked out or not.
create or replace function public.academy_login_success(p_email text)
returns void
language sql
as $func$
  delete from public.academy_login_attempts where email = p_email;
$func$;

-- Service role only: a student who could call these directly could clear or
-- forge their own lock state.
revoke all on function public.academy_login_locked(text) from public, anon, authenticated;
revoke all on function public.academy_login_fail(text, integer, integer) from public, anon, authenticated;
revoke all on function public.academy_login_success(text) from public, anon, authenticated;
grant execute on function public.academy_login_locked(text) to service_role;
grant execute on function public.academy_login_fail(text, integer, integer) to service_role;
grant execute on function public.academy_login_success(text) to service_role;
