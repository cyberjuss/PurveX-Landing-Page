-- One row per student, holding the Azure side of the Sentinel pipeline: the
-- Log Analytics workspace, its Sentinel onboarding, the data collection rule
-- that routes the pod's logs, the Arc machine name the rule binds to, and the
-- Entra B2B guest invite that lets the student sign in to their own workspace.
--
-- Provisioned out of band when an account becomes Range Pro (the Stripe
-- webhook -> lib/range-billing.ts -> lib/academy-azure.ts, service-role only),
-- and bound to the Arc machine once the pod first boots and registers.
--
-- All writes go through the server-side service-role client, so RLS is on with
-- a read-your-own policy and no write policy: the same posture as
-- academy_subscriptions, where a student being able to write the row would be
-- a way to grant themselves something. Run this once in the Supabase SQL
-- editor (or via the Supabase CLI/MCP), after academy.sql and range_pro.sql.

create table if not exists public.student_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  -- 'pending' before the first provisioning run, 'active' once the workspace,
  -- Sentinel, the DCR and the guest invite are all in place, 'error' when a
  -- run failed partway (last_error says how). A row is safe to re-provision
  -- from any state: every Azure call is idempotent.
  status text not null default 'pending',
  -- Full ARM resource id of the Log Analytics workspace.
  workspace_resource_id text,
  -- The workspace GUID (Log Analytics "customer id") a student pastes or that
  -- the UI-tier KQL console queries against.
  workspace_customer_id text,
  -- Full ARM resource id of the data collection rule.
  dcr_resource_id text,
  -- The shared data collection endpoint the DCR was pointed at, kept for
  -- debugging which region's endpoint a student's logs flow through.
  dce_resource_id text,
  -- The Arc machine this student's pod registers as (casefile-<id8>), the name
  -- the DCR association binds to once the pod first boots.
  arc_resource_name text,
  -- The Entra B2B guest invite and the directory object it created, so a
  -- re-run skips re-inviting and a cleanup can find the guest to remove.
  guest_invite_id text,
  guest_invite_status text,
  guest_user_object_id text,
  -- The role assignment GUID granting the guest Sentinel Reader on the
  -- workspace, stored so a re-run reuses the same name rather than stacking.
  role_assignment_name text,
  provisioned_at timestamptz,
  -- Null until the pod has booted and the DCR is bound to its Arc machine.
  dcr_bound_at timestamptz,
  last_error text,
  updated_at timestamptz not null default now()
);

create index if not exists student_workspaces_status_idx
  on public.student_workspaces (status);

alter table public.student_workspaces enable row level security;

-- Read-your-own only, same as academy_subscriptions. Every write goes through
-- the service-role key, which bypasses RLS; there is deliberately no insert,
-- update or delete policy for authenticated users.
drop policy if exists "Students read their own workspace" on public.student_workspaces;
create policy "Students read their own workspace"
  on public.student_workspaces for select
  using (auth.uid() = user_id);
