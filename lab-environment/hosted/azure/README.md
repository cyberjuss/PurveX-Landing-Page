# Student Sentinel environments (Azure)

Real Microsoft Sentinel access is the Range product. Each student gets their own
Log Analytics workspace with Sentinel on it, their domain controller ships logs
into it over Azure Arc, and the student signs in as a read-only Entra guest to
hunt their own telemetry in the real console.

The live provisioning path is the runtime REST code in
`frontend/src/lib/academy-azure.ts`; this Terraform is the **shared stack** plus
the source of truth for the per-student resource shapes. As of 2026-12-30 the
shared stack (resource group + DCE) is applied, both service principals exist,
and the per-student path has been validated end to end against the live
subscription. Apply it from a session with the Azure credentials (see
Prerequisites), starting with the shared stack.

## Layout

- `shared/` — applied once. Resource group + the per-region Data Collection
  Endpoint. Outputs `data_collection_endpoint_id`, which the per-student module
  takes as input.
- `.` (this directory) — the per-student module. Applied once per student, with
  its own remote state keyed by `student_id`. Creates the workspace, Sentinel,
  the data collection rule, and the guest + role assignment.

## What routes where

AMA delivers Windows logs on two streams, and the cases read the two tables they
land in:

| Source (on the DC) | Stream | Table | Weeks that need it |
|---|---|---|---|
| Security channel (4624/4625/4662/4697/4720 …) | `Microsoft-SecurityEvent` | `SecurityEvent` | 1, 7, part of 5 |
| Sysmon Operational (1/3/11/13/22) + System | `Microsoft-Event` | `Event` | 0, 2, 3, 4, 5, 6 |

The Sysmon → `Event` route is the fix for the weeks whose answers were empty:
Sysmon never reaches `SecurityEvent`, so the answer keys query `Event` filtered
to `Source == "Microsoft-Windows-Sysmon"`.

### Both tables must exist before the DCR

A fresh workspace has neither `SecurityEvent` nor `Event` until one is created,
and a DCR that routes to a missing table fails to create with `InvalidOutput
Table`. Both paths handle this the same way, creating the two tables by name
first: the module declares `azurerm_log_analytics_workspace_table` for each and
makes the DCR depend on them; the runtime code PUTs each via the Tables API and
waits until it is queryable before the DCR PUT.

## Ordering (the one thing to get right)

The DCR can only bind to the Arc machine **after the pod's first boot has run
`azcmagent connect`** — at sign-up the machine does not exist yet. So:

1. Sign-up applies the per-student module with `associate_machine = false`
   (workspace + Sentinel + DCR + guest).
2. The pod boots, `firstBootScript` runs `azcmagent connect --resource-name
   casefile-<id8> --tags student=<id>` (see `firstBootScript` /
   `mintArcToken` in `frontend/src/lib/academy-hosted.ts`).
3. The binding is made, one of three ways:
   - a second apply with `associate_machine = true`, once the machine is up; or
   - Range calls the DCR-association API after it sees the pod ready; or
   - a tag-based Azure Policy (DINE) that associates the DCR to any Arc machine
     carrying `student=<id>` — preferred for rebuilt pods, not yet written here.

## Prerequisites (owned by you, never pasted into chat or the repo)

- Azure subscription + the shared resource group (`shared/` makes it).
- An **onboarding** service principal for pods: role **Azure Connected Machine
  Onboarding**, scoped to the resource group. Its id/secret go in Range's server
  env (`HOSTED_LAB_ARC_*`), never on a pod. Range mints a short-lived token from
  it per launch.
- A **provisioning** service principal for this Terraform: rights to create
  workspaces, DCRs, role assignments, and (Entra) **Guest Inviter** +
  `User.Invite.All`. Used by the sign-up workflow, not by pods.
- Entra external-collaboration set to the most restrictive guest permissions.

## Range server env (Vercel) for Arc onboarding

```
HOSTED_LAB_ARC_TENANT_ID
HOSTED_LAB_ARC_SUBSCRIPTION_ID
HOSTED_LAB_ARC_CLIENT_ID
HOSTED_LAB_ARC_CLIENT_SECRET      # onboarding SP; never reaches a pod
HOSTED_LAB_ARC_RESOURCE_GROUP     # same RG as shared/
HOSTED_LAB_ARC_LOCATION           # same region as the DCE
```

Unset any of these and pods build exactly as before, with no Arc step.

## Range server env (Vercel) for per-student provisioning

These drive the runtime provisioning in `src/lib/academy-azure.ts`, which
creates each student's workspace + Sentinel + DCR by ARM/Graph REST when they
become Pro (the Stripe webhook), and the one-time backfill
(`npm run backfill:azure`). The tenant, subscription, resource group and region
are reused from the Arc block above.

```
HOSTED_LAB_AZURE_PROV_CLIENT_ID      # provisioning SP (separate from onboarding)
HOSTED_LAB_AZURE_PROV_CLIENT_SECRET  # lives only in Range server env, never on a pod
HOSTED_LAB_AZURE_DCE_ID              # full ARM id of the shared DCE from shared/
HOSTED_LAB_AZURE_DAILY_QUOTA_GB      # optional, default 1
HOSTED_LAB_AZURE_RETENTION_DAYS      # optional, default 30
HOSTED_LAB_AZURE_SENTINEL_ROLE_ID    # optional, default Microsoft Sentinel Reader
HOSTED_LAB_AZURE_INVITE_REDIRECT     # optional, default https://portal.azure.com
```

The provisioning SP needs, on the resource group: workspace + DCR contributor
rights and role-assignment (Owner or User Access Administrator) to grant the
guest Sentinel Reader; and in the directory: the Graph `User.Invite.All`
application permission for the B2B guest invite. Unset the first three and
provisioning is off: accounts become Pro with no workspace, exactly as before.
