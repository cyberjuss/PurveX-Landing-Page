import "server-only";
import { createHash, randomUUID } from "crypto";
import { listLiveStudentWorkspaces, loadStudentWorkspace, patchStudentWorkspace, type StudentWorkspace } from "@/lib/academy-store";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { sendEmail } from "@/lib/email";
import { sentinelInviteEmail } from "@/lib/academy-emails";
import { isRangePro } from "@/lib/range-plan";

// Where the branded invite email links back to. Reuses the hosted-lab sync
// origin, falling back to production, so the email never points nowhere.
const siteOrigin = () => (process.env.HOSTED_LAB_SYNC_URL || "https://purvex.io").replace(/\/+$/, "");

// The per-student Azure side of the Sentinel pipeline, provisioned by ARM and
// Graph REST calls straight from Range's server. The Terraform module in
// lab-environment/hosted/azure/ is the source of truth for the resource shapes
// below (workspace, Sentinel onboarding, the data collection rule and its two
// log routes); this file is how those same resources get created per student at
// runtime, without running Terraform from a serverless function.
//
// Two service principals are in play and kept apart. The onboarding SP (see
// mintArcToken in academy-hosted.ts) only registers a machine into the resource
// group, and only its short-lived token ever reaches a pod. The provisioning SP
// here holds workspace, DCR and role-assignment rights on the resource group
// plus guest-invite rights in the directory, and its secret lives only in this
// server's env. Nothing from this file touches a pod.

// Pinned so a new default API version cannot change a request's shape under us.
const API = {
  workspace: "2023-09-01",
  sentinel: "2023-11-01",
  tables: "2022-10-01",
  dcr: "2023-03-11",
  dcra: "2023-03-11",
  role: "2022-04-01",
  machine: "2023-10-03-preview",
};

// Well-known "Microsoft Sentinel Reader" role definition id. Scoped to the
// student's own workspace, so the guest can read their logs and nothing else.
const SENTINEL_READER_ROLE = "8d289c81-5878-46d4-8554-54e1e3d8b5cb";

const ARM = "https://management.azure.com";

function azureCfg() {
  const e = Object.fromEntries(
    Object.entries(process.env)
      .filter(([k]) => k.startsWith("HOSTED_LAB_"))
      .map(([k, v]) => [k, (v ?? "").trim()])
  );
  return {
    // Reused from the Arc onboarding block: the same tenant, subscription,
    // resource group and region the pods register into.
    tenantId: e.HOSTED_LAB_ARC_TENANT_ID || "",
    subscriptionId: e.HOSTED_LAB_ARC_SUBSCRIPTION_ID || "",
    resourceGroup: e.HOSTED_LAB_ARC_RESOURCE_GROUP || "",
    location: e.HOSTED_LAB_ARC_LOCATION || "eastus",
    // The provisioning SP. Separate credentials from the onboarding SP above.
    clientId: e.HOSTED_LAB_AZURE_PROV_CLIENT_ID || "",
    clientSecret: e.HOSTED_LAB_AZURE_PROV_CLIENT_SECRET || "",
    // The shared data collection endpoint from azure/shared, as a full ARM id.
    dceId: e.HOSTED_LAB_AZURE_DCE_ID || "",
    dailyQuotaGb: Math.max(0.1, Number(e.HOSTED_LAB_AZURE_DAILY_QUOTA_GB) || 1),
    retentionDays: Math.max(7, Number(e.HOSTED_LAB_AZURE_RETENTION_DAYS) || 30),
    sentinelRoleId: e.HOSTED_LAB_AZURE_SENTINEL_ROLE_ID || SENTINEL_READER_ROLE,
    inviteRedirect: e.HOSTED_LAB_AZURE_INVITE_REDIRECT || "https://portal.azure.com",
  };
}

type AzureCfg = ReturnType<typeof azureCfg>;

/** Every field the provisioning calls need. Guards the whole file: an unset or
 *  half-set env means provisioning is simply off, same as the Arc block. */
function configured(c: AzureCfg): boolean {
  return Boolean(c.tenantId && c.subscriptionId && c.resourceGroup && c.clientId && c.clientSecret && c.dceId);
}

const short = (userId: string) => userId.replace(/-/g, "").slice(0, 8);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Mints an app-only token for one of Azure's REST surfaces. Returns null on any
 *  failure, so a caller treats a token problem the same as "not configured"
 *  rather than throwing into a webhook or a status poll. */
async function mintToken(c: AzureCfg, resource: "arm" | "graph" | "logs"): Promise<string | null> {
  const scope =
    resource === "arm"
      ? `${ARM}/.default`
      : resource === "logs"
        ? "https://api.loganalytics.io/.default"
        : "https://graph.microsoft.com/.default";
  try {
    const res = await fetch(`https://login.microsoftonline.com/${c.tenantId}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: c.clientId,
        client_secret: c.clientSecret,
        scope,
      }),
    });
    if (!res.ok) {
      console.error(`[academy-azure] ${resource} token endpoint returned`, res.status);
      return null;
    }
    const data = (await res.json()) as { access_token?: string };
    return data.access_token ?? null;
  } catch (err) {
    console.error("[academy-azure] token mint threw", err instanceof Error ? `${err.name}: ${err.message}` : err);
    return null;
  }
}

/** The provisioning SP's ARM token. Exported for the backfill script, which
 *  only needs to know provisioning is reachable before it starts a long run. */
export async function mintProvisioningToken(): Promise<string | null> {
  const c = azureCfg();
  if (!configured(c)) return null;
  return mintToken(c, "arm");
}

type ArmResult = { ok: boolean; status: number; body: unknown };

async function arm(token: string, method: string, url: string, body?: unknown): Promise<ArmResult> {
  try {
    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    let parsed: unknown = null;
    const text = await res.text();
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }
    return { ok: res.ok, status: res.status, body: parsed };
  } catch (err) {
    console.error("[academy-azure] ARM request threw", method, err instanceof Error ? err.message : err);
    return { ok: false, status: 0, body: null };
  }
}

function wsResourceId(c: AzureCfg, userId: string): string {
  return `/subscriptions/${c.subscriptionId}/resourceGroups/${c.resourceGroup}/providers/Microsoft.OperationalInsights/workspaces/log-purvex-${short(userId)}`;
}

function dcrResourceId(c: AzureCfg, userId: string): string {
  return `/subscriptions/${c.subscriptionId}/resourceGroups/${c.resourceGroup}/providers/Microsoft.Insights/dataCollectionRules/dcr-purvex-${short(userId)}`;
}

function machineResourceId(c: AzureCfg, arcName: string): string {
  return `/subscriptions/${c.subscriptionId}/resourceGroups/${c.resourceGroup}/providers/Microsoft.HybridCompute/machines/${arcName}`;
}

/** The DCR body. Two routes, identical to the Terraform module: the Security
 *  channel streams to the SecurityEvent table, and the Sysmon Operational log
 *  plus the System log stream to the Event table. Built-in streams, so no
 *  custom table or transform is needed. */
function dcrBody(c: AzureCfg, workspaceResourceId: string) {
  return {
    location: c.location,
    properties: {
      dataCollectionEndpointId: c.dceId,
      streamDeclarations: {},
      dataSources: {
        windowsEventLogs: [
          {
            name: "security-channel",
            streams: ["Microsoft-SecurityEvent"],
            xPathQueries: ["Security!*"],
          },
          {
            name: "sysmon-and-system",
            streams: ["Microsoft-Event"],
            xPathQueries: ["Microsoft-Windows-Sysmon/Operational!*", "System!*"],
          },
        ],
      },
      destinations: {
        logAnalytics: [{ name: "student-ws", workspaceResourceId }],
      },
      dataFlows: [
        { streams: ["Microsoft-SecurityEvent"], destinations: ["student-ws"] },
        { streams: ["Microsoft-Event"], destinations: ["student-ws"] },
      ],
    },
  };
}

/** A DCR cannot route to a table that is not in the workspace yet: the PUT
 *  fails with InvalidOutputTable. A fresh workspace has no SecurityEvent or
 *  Event table until something creates it, so create each standard table by
 *  name (the Tables API provisions Azure's built-in schema). Idempotent, and
 *  the PUT is async, so confirm the table is queryable before returning so the
 *  DCR that follows does not race ahead of it. */
async function ensureTable(c: AzureCfg, token: string, wsId: string, name: string): Promise<boolean> {
  await arm(token, "PUT", `${ARM}${wsId}/tables/${name}?api-version=${API.tables}`, {
    properties: { totalRetentionInDays: c.retentionDays, schema: { name } },
  });
  for (let i = 0; i < 6; i++) {
    const g = await arm(token, "GET", `${ARM}${wsId}/tables/${name}?api-version=${API.tables}`);
    if (g.ok) return true;
    await sleep(3000);
  }
  return false;
}

type EnsureResult = { ok: boolean; status: StudentWorkspace["status"]; detail?: string };

/** Creates (or confirms) a student's workspace, Sentinel onboarding, DCR, guest
 *  invite and Sentinel Reader role. Idempotent: every call PUTs the same
 *  resources, and anything already recorded is reused rather than remade. Never
 *  throws; a failure lands in the row's status/last_error and is returned. A
 *  null return means provisioning is not configured, so the caller does nothing.
 */
export async function ensureStudentWorkspace(userId: string, emailHint?: string | null): Promise<EnsureResult | null> {
  const c = azureCfg();
  if (!configured(c)) return null;

  const existing = await loadStudentWorkspace(userId);
  // Already fully provisioned. The DCR-to-machine binding is a separate step
  // (bindDcrToArcMachine) that only works once the pod has booted, so "active"
  // here does not depend on it.
  if (existing?.status === "active" && existing.workspaceResourceId && existing.dcrResourceId) {
    return { ok: true, status: "active" };
  }

  const email = emailHint ?? existing?.email ?? (await lookupEmail(userId));
  const arcName = existing?.arcResourceName ?? `casefile-${short(userId)}`;
  await patchStudentWorkspace(userId, email, { status: "provisioning", arcResourceName: arcName, dceResourceId: c.dceId });

  const token = await mintToken(c, "arm");
  if (!token) {
    await patchStudentWorkspace(userId, email, { status: "error", lastError: "could not mint ARM token" });
    return { ok: false, status: "error", detail: "token" };
  }

  // Workspace.
  const wsId = wsResourceId(c, userId);
  const ws = await arm(token, "PUT", `${ARM}${wsId}?api-version=${API.workspace}`, {
    location: c.location,
    properties: {
      sku: { name: "PerGB2018" },
      retentionInDays: c.retentionDays,
      workspaceCapping: { dailyQuotaGb: c.dailyQuotaGb },
    },
    tags: { purvex: "student-lab", student: userId },
  });
  if (!ws.ok) {
    const detail = `workspace PUT ${ws.status}`;
    await patchStudentWorkspace(userId, email, { status: "error", lastError: detail });
    return { ok: false, status: "error", detail };
  }
  const customerId = (ws.body as { properties?: { customerId?: string } })?.properties?.customerId ?? null;
  await patchStudentWorkspace(userId, email, { workspaceResourceId: wsId, workspaceCustomerId: customerId });

  // Sentinel onboarding on that workspace. A 409 means it is already onboarded.
  const onboard = await arm(
    token,
    "PUT",
    `${ARM}${wsId}/providers/Microsoft.SecurityInsights/onboardingStates/default?api-version=${API.sentinel}`,
    { properties: {} }
  );
  if (!onboard.ok && onboard.status !== 409) {
    const detail = `sentinel onboard ${onboard.status}`;
    await patchStudentWorkspace(userId, email, { status: "error", lastError: detail });
    return { ok: false, status: "error", detail };
  }

  // The destination tables must exist before the DCR routes to them.
  for (const table of ["SecurityEvent", "Event"]) {
    if (!(await ensureTable(c, token, wsId, table))) {
      const detail = `table ${table} not ready`;
      await patchStudentWorkspace(userId, email, { status: "error", lastError: detail });
      return { ok: false, status: "error", detail };
    }
  }

  // Data collection rule.
  const dcrId = dcrResourceId(c, userId);
  const dcr = await arm(token, "PUT", `${ARM}${dcrId}?api-version=${API.dcr}`, dcrBody(c, wsId));
  if (!dcr.ok) {
    const detail = `dcr PUT ${dcr.status}`;
    await patchStudentWorkspace(userId, email, { status: "error", lastError: detail });
    return { ok: false, status: "error", detail };
  }
  await patchStudentWorkspace(userId, email, { dcrResourceId: dcrId });

  // Entra B2B guest invite, so the student can sign in to their own workspace.
  // Skipped when a prior run already created the guest, so a re-run never sends
  // a second invitation. Best-effort: a workspace with no guest yet is still a
  // working workspace, so an invite failure does not fail the whole run.
  let guestObjectId = existing?.guestUserObjectId ?? null;
  if (!guestObjectId && email) {
    const graph = await mintToken(c, "graph");
    if (graph) {
      const invite = await arm(graph, "POST", "https://graph.microsoft.com/v1.0/invitations", {
        invitedUserEmailAddress: email,
        inviteRedirectUrl: c.inviteRedirect,
        // Microsoft's own invitation email is suppressed. Range sends its own
        // branded invite below, with the redeem link, so the student gets one
        // on-brand email instead of a generic security notice.
        sendInvitationMessage: false,
      });
      if (invite.ok) {
        const b = invite.body as { id?: string; status?: string; invitedUser?: { id?: string }; inviteRedeemUrl?: string };
        guestObjectId = b.invitedUser?.id ?? null;
        await patchStudentWorkspace(userId, email, {
          guestInviteId: b.id ?? null,
          guestInviteStatus: b.status ?? "sent",
          guestUserObjectId: guestObjectId,
        });
        // The redeem URL is a credential: email it to the invited address only,
        // and never store or log it. A send failure is best-effort, the same as
        // the invite itself.
        if (b.inviteRedeemUrl) {
          const mail = sentinelInviteEmail({ name: null, email }, b.inviteRedeemUrl, siteOrigin());
          await sendEmail(email, mail.subject, mail.html).catch(() => false);
        }
      } else {
        console.error("[academy-azure] guest invite failed", invite.status);
      }
    }
  }

  // Sentinel Reader for that guest, scoped to this workspace only. A freshly
  // invited guest takes a few seconds to replicate before a role assignment
  // accepts it as a principal, which returns a 400/403/404 until it lands, so
  // retry a handful of times within the run. A 409 means the assignment is
  // already there. Any other status is a real error that waiting will not fix.
  let roleOk = false;
  if (guestObjectId) {
    const name = existing?.roleAssignmentName ?? randomUUID();
    for (let attempt = 0; attempt < 4 && !roleOk; attempt++) {
      if (attempt > 0) await sleep(5000);
      const role = await arm(
        token,
        "PUT",
        `${ARM}${wsId}/providers/Microsoft.Authorization/roleAssignments/${name}?api-version=${API.role}`,
        {
          properties: {
            roleDefinitionId: `/subscriptions/${c.subscriptionId}/providers/Microsoft.Authorization/roleDefinitions/${c.sentinelRoleId}`,
            principalId: guestObjectId,
            principalType: "User",
          },
        }
      );
      if (role.ok || role.status === 409) {
        roleOk = true;
        await patchStudentWorkspace(userId, email, { roleAssignmentName: name });
      } else if (![400, 403, 404].includes(role.status)) {
        console.error("[academy-azure] role assignment failed", role.status);
        break;
      }
    }
    if (!roleOk) console.error("[academy-azure] sentinel reader not applied yet; a later run retries");
  }

  // "active" only once the student can actually read their workspace: the guest
  // exists and holds Sentinel Reader. If the invite or its read access is not in
  // place yet, stay 'provisioning' so the next run (a later Pro event, or the
  // backfill) retries just those steps. The workspace, Sentinel and DCR are
  // already done and every call is idempotent, so a re-run is cheap. When there
  // is no email to invite, there is nothing more this can do, so it is active.
  const settled = email ? Boolean(guestObjectId) && roleOk : true;
  if (settled) {
    await patchStudentWorkspace(userId, email, { status: "active", provisionedAt: new Date().toISOString(), lastError: null });
    return { ok: true, status: "active" };
  }
  const pending = !guestObjectId ? "guest invite pending" : "sentinel reader role pending";
  await patchStudentWorkspace(userId, email, { status: "provisioning", lastError: pending });
  return { ok: true, status: "provisioning", detail: pending };
}

/** Binds the student's DCR to their Arc machine, which only exists once the pod
 *  has booted and registered. A no-op when already bound, when the workspace was
 *  never provisioned, or when the machine is not there yet (so a later poll
 *  retries). Never throws. */
export async function bindDcrToArcMachine(userId: string): Promise<boolean> {
  const c = azureCfg();
  if (!configured(c)) return false;

  const row = await loadStudentWorkspace(userId);
  if (!row || !row.dcrResourceId || !row.arcResourceName) return false;

  const token = await mintToken(c, "arm");
  if (!token) return false;

  const machineId = machineResourceId(c, row.arcResourceName);
  // The machine only shows up after the pod's first boot connects it. A 404
  // here is the normal "not booted yet" case (or the pod is stopped), so leave
  // it for the next poll.
  const machine = await arm(token, "GET", `${ARM}${machineId}?api-version=${API.machine}`);
  if (!machine.ok) return false;

  // Bind the DCR to the machine, once. Idempotent PUT; a 409 means it is
  // already there. dcrBoundAt records that this half is done so we do not
  // re-PUT it on every poll.
  if (!row.dcrBoundAt) {
    const assoc = await arm(
      token,
      "PUT",
      `${ARM}${machineId}/providers/Microsoft.Insights/dataCollectionRuleAssociations/casefile-dcr?api-version=${API.dcra}`,
      { properties: { dataCollectionRuleId: row.dcrResourceId } }
    );
    if (!assoc.ok && assoc.status !== 409) {
      console.error("[academy-azure] DCR association failed", assoc.status);
      return false;
    }
    await patchStudentWorkspace(userId, row.email, { dcrBoundAt: new Date().toISOString() });
  }

  // Ensure the Azure Monitor Agent is installed and healthy. This is the step
  // that actually ships logs: the association above only names the rule, so
  // without the agent the workspace stays empty. Checked on every poll and NOT
  // gated on dcrBoundAt, so a machine bound before this step existed -- or one
  // whose agent was removed or whose install failed -- self-heals on its own,
  // with no manual dcr_bound_at reset. Success is reported only once the
  // extension reports Succeeded, so a half-finished install (for instance the
  // pod going offline mid-install) keeps being retried rather than left as done.
  const ext = await arm(token, "GET", `${ARM}${machineId}/extensions/AzureMonitorWindowsAgent?api-version=${API.machine}`);
  const extState = (ext.body as { properties?: { provisioningState?: string } } | null)?.properties?.provisioningState;
  if (ext.ok && extState === "Succeeded") return true;

  // Absent, still creating, or failed: (re)issue the install. A 409 (HCRP409)
  // means an install is already in progress, which is fine; any other failure
  // is logged and left for the next poll.
  const ama = await arm(
    token,
    "PUT",
    `${ARM}${machineId}/extensions/AzureMonitorWindowsAgent?api-version=${API.machine}`,
    {
      location: c.location,
      properties: {
        publisher: "Microsoft.Azure.Monitor",
        type: "AzureMonitorWindowsAgent",
        enableAutomaticUpgrade: true,
      },
    }
  );
  if (!ama.ok && ama.status !== 409) {
    console.error("[academy-azure] AMA extension install failed", ama.status);
  }
  // Not confirmed up yet: the next poll checks whether it reached Succeeded.
  return false;
}

/** Tears down a student's Azure footprint when they are no longer Pro from any
 *  source: deletes the Sentinel Reader role, removes the Entra guest (which
 *  revokes sign-in entirely), drops the DCR and its Arc association, and
 *  permanently deletes the workspace so ingestion billing stops now rather than
 *  lingering through the 14-day soft-delete window. Every step is best-effort
 *  and a 404 counts as already gone, so a half-finished earlier run completes
 *  cleanly. The row is kept for audit but every resource handle is cleared, so a
 *  later re-subscribe provisions from scratch instead of reusing dead ids.
 *  Returns null when provisioning is not configured. Never throws. */
export async function teardownStudentWorkspace(userId: string): Promise<EnsureResult | null> {
  const c = azureCfg();
  if (!configured(c)) return null;

  const row = await loadStudentWorkspace(userId);
  if (!row || (!row.workspaceResourceId && !row.guestUserObjectId && !row.dcrResourceId)) {
    // Nothing was ever provisioned (or it is already gone). Record the terminal
    // state so a status read is unambiguous, then stop.
    if (row && row.status !== "deprovisioned") {
      await patchStudentWorkspace(userId, row.email, { status: "deprovisioned", lastError: null });
    }
    return { ok: true, status: "deprovisioned" };
  }

  const token = await mintToken(c, "arm");
  if (!token) {
    await patchStudentWorkspace(userId, row.email, { lastError: "teardown: could not mint ARM token" });
    return { ok: false, status: "error", detail: "token" };
  }

  // A delete that returns 200/202/204, succeeds, or 404 (already gone) is fine.
  const gone = (r: ArmResult) => r.ok || [200, 202, 204, 404].includes(r.status);

  // Scoped Sentinel Reader on the workspace. (Deleting the workspace would drop
  // it too, but removing it first revokes read access even if the workspace
  // delete is slow or the guest is comped elsewhere.)
  if (row.workspaceResourceId && row.roleAssignmentName) {
    await arm(
      token,
      "DELETE",
      `${ARM}${row.workspaceResourceId}/providers/Microsoft.Authorization/roleAssignments/${row.roleAssignmentName}?api-version=${API.role}`
    );
  }

  // The DCR -> Arc machine association, then the DCR itself.
  if (row.arcResourceName && row.dcrBoundAt) {
    await arm(
      token,
      "DELETE",
      `${ARM}${machineResourceId(c, row.arcResourceName)}/providers/Microsoft.Insights/dataCollectionRuleAssociations/casefile-dcr?api-version=${API.dcra}`
    );
  }
  if (row.dcrResourceId) {
    await arm(token, "DELETE", `${ARM}${row.dcrResourceId}?api-version=${API.dcr}`);
  }

  // The workspace, forced so it is purged now (billing stops) instead of sitting
  // recoverable for 14 days. A failure here is the one worth surfacing: it means
  // we may still be paying for ingestion, so leave the row in error to retry.
  if (row.workspaceResourceId) {
    const del = await arm(token, "DELETE", `${ARM}${row.workspaceResourceId}?api-version=${API.workspace}&force=true`);
    if (!gone(del)) {
      await patchStudentWorkspace(userId, row.email, { status: "error", lastError: `teardown: workspace delete ${del.status}` });
      return { ok: false, status: "error", detail: `workspace ${del.status}` };
    }
  }

  // The Entra B2B guest. Removing the user object revokes their sign-in to the
  // tenant outright, not just this workspace. Unlike the deletes above, this one
  // is checked: the provisioning SP needs Graph user-delete rights
  // (User.ReadWrite.All), and without them this returns 403. A swallowed 403
  // used to leave a guest behind on every teardown with no trace, so a failure
  // here is surfaced and the guest handle is kept (the costly resources are
  // already gone, so the account is still "deprovisioned" -- the note just says
  // a dangling guest remains to be reaped once the grant is in place).
  let guestNote: string | null = null;
  let keepGuest = false;
  if (row.guestUserObjectId) {
    const graph = await mintToken(c, "graph");
    const del = graph ? await arm(graph, "DELETE", `https://graph.microsoft.com/v1.0/users/${row.guestUserObjectId}`) : null;
    if (!del || !gone(del)) {
      guestNote = `teardown: guest ${row.guestUserObjectId} not deleted${del ? ` (${del.status})` : " (no graph token)"}`;
      keepGuest = true;
      console.error("[workspace-teardown]", guestNote);
    }
  }

  await patchStudentWorkspace(userId, row.email, {
    status: "deprovisioned",
    workspaceResourceId: null,
    workspaceCustomerId: null,
    dcrResourceId: null,
    dcrBoundAt: null,
    roleAssignmentName: null,
    provisionedAt: null,
    // Keep the guest handles when the delete failed, so the dangling account can
    // be found and reaped later; otherwise clear them. lastError carries why.
    ...(keepGuest
      ? { lastError: guestNote }
      : { guestInviteId: null, guestInviteStatus: null, guestUserObjectId: null, lastError: null }),
  });
  return { ok: true, status: "deprovisioned" };
}

async function lookupEmail(userId: string): Promise<string | null> {
  if (!supabaseAdmin) return null;
  const { data } = await supabaseAdmin
    .from("academy_subscriptions")
    .select("email")
    .eq("user_id", userId)
    .maybeSingle();
  return (data?.email as string | undefined) ?? null;
}

// Below this share of a run reading as non-Pro, a sweep is normal daily attrition;
// at or above it (and at least SWEEP_SANITY_MIN accounts), the entitlement reads
// are assumed to be failing -- a Supabase outage reads as "nobody is Pro" -- and
// the run tears nothing down. Teardown force-purges, so there is no undo to lean on.
const SWEEP_SANITY_MIN = 4;
const SWEEP_SANITY_SHARE = 0.5;

/** The mass-purge guard, pulled out so it can be tested without Azure or a DB
 *  (the same reason shouldStopIdle was extracted in academy-hosted.ts). Returns
 *  false when one run finds an improbable share of workspaces reading non-Pro --
 *  a Supabase outage reads as "nobody is Pro" -- so the sweep tears nothing down.
 *  True on a normal trickle of genuine lapses. */
export function shouldRunWorkspaceSweep(lapsed: number, live: number): boolean {
  return !(lapsed >= SWEEP_SANITY_MIN && lapsed > live * SWEEP_SANITY_SHARE);
}

/** The daily safety net for workspaces, the mirror of the hosted-lab lapsed-pro
 *  sweep (academy-hosted.ts). Every workspace that still holds Azure resources,
 *  checked against the real entitlement from every source; any account with no
 *  Pro left is torn down, so a cohort seat running out -- a clock no webhook ever
 *  fires for -- or a cancel whose webhook was missed stops costing ingestion.
 *
 *  Fail-safe twice over: an entitlement check that throws leaves that workspace
 *  alone, and a run that finds an improbable share of workspaces suddenly non-Pro
 *  tears nothing down and logs for a human, rather than mass-purging on an outage.
 */
export async function teardownLapsedWorkspaces(): Promise<{ removed: number; lapsed: number; skipped?: string }> {
  const c = azureCfg();
  if (!configured(c)) return { removed: 0, lapsed: 0 };
  const live = await listLiveStudentWorkspaces();
  if (!live.length) return { removed: 0, lapsed: 0 };

  // Decide first, act second. Only positive evidence of "no longer Pro" counts;
  // a check that errors keeps the workspace.
  const lapsed: string[] = [];
  for (const { userId, email } of live) {
    try {
      const pro = await isRangePro({ id: userId, email: email ?? (await lookupEmail(userId)), name: null });
      if (!pro) lapsed.push(userId);
    } catch (err) {
      console.error("[workspace-sweep] entitlement check failed, keeping", userId, err instanceof Error ? err.message : err);
    }
  }

  if (!shouldRunWorkspaceSweep(lapsed.length, live.length)) {
    const skipped = `refused: ${lapsed.length}/${live.length} workspaces read as non-Pro in one run`;
    console.error("[workspace-sweep]", skipped, "-- entitlement reads look unhealthy, tearing nothing down");
    return { removed: 0, lapsed: lapsed.length, skipped };
  }

  let removed = 0;
  for (const userId of lapsed) {
    try {
      const r = await teardownStudentWorkspace(userId);
      if (r?.status === "deprovisioned") removed++;
    } catch (err) {
      console.error("[workspace-sweep] teardown failed", userId, err instanceof Error ? err.message : err);
    }
  }
  return { removed, lapsed: lapsed.length };
}

// ---- Build-a-detection (Phase 2) ----------------------------------------
// A student authors a Sentinel scheduled analytics rule, we run it to show it
// fires on the planted attack, and we deploy it as a real rule in THEIR
// workspace. The provisioning SP does the write server-side; the student never
// holds more than Sentinel Reader on their own workspace, and never a token.
//
// Account isolation is by construction: the workspace is always derived from
// the session userId (wsResourceId / the stored customer id), never from
// anything the student sends. Their input is only a query, a display name and a
// severity, each validated before it reaches Azure.

export type DetectionSeverity = "Informational" | "Low" | "Medium" | "High";
const DETECTION_SEVERITIES: readonly DetectionSeverity[] = ["Informational", "Low", "Medium", "High"];
const DETECTION_NAME_RE = /^[A-Za-z0-9 _-]{1,80}$/;
const DETECTION_KQL_MAX = 8000;
// A generous ceiling that still bounds what one student can create, so a bug or
// abuse cannot fill a workspace with rules.
const DETECTION_RULE_QUOTA = 25;

export type DetectionInput = { name: string; kql: string; severity: DetectionSeverity };
export type DetectionResult = { ok: boolean; status?: number; detail?: string; ruleId?: string };
export type DetectionQueryResult =
  | { ok: true; count: number; columns: string[]; rows: unknown[][] }
  | { ok: false; status?: number; detail: string };

/** A stable rule id per (student, rule name), so re-deploying the same name
 *  updates that rule in place instead of piling up a new one each time. The
 *  Sentinel alertRule name segment must be a GUID, so derive one from a hash. */
function ruleIdFor(userId: string, name: string): string {
  const h = createHash("sha256").update(`${userId}:${name.trim().toLowerCase()}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/** Validate and normalise student input once, for both run and deploy. */
function validateDetection(input: Partial<DetectionInput>): { ok: true; value: DetectionInput } | { ok: false; detail: string } {
  const name = (input.name ?? "").trim();
  const kql = (input.kql ?? "").trim();
  const severity = input.severity as DetectionSeverity;
  if (!DETECTION_NAME_RE.test(name)) return { ok: false, detail: "Rule name must be 1-80 characters: letters, numbers, spaces, hyphen or underscore." };
  if (!kql) return { ok: false, detail: "Write a query first." };
  if (kql.length > DETECTION_KQL_MAX) return { ok: false, detail: `Query is too long (max ${DETECTION_KQL_MAX} characters).` };
  if (!DETECTION_SEVERITIES.includes(severity)) return { ok: false, detail: "Pick a severity." };
  return { ok: true, value: { name, kql, severity } };
}

function armErrorDetail(body: unknown, status: number, verb: string): string {
  const message =
    typeof body === "object" && body && "error" in body
      ? (body as { error?: { message?: string } }).error?.message
      : undefined;
  return String(message ?? `${verb} failed (${status})`).slice(0, 300);
}

/** Run a student's KQL read-only against THEIR workspace and return what it
 *  matches right now: the instant "does my detection catch the attack" check,
 *  before or without deploying it. The Logs query API cannot modify anything
 *  and is scoped to this one workspace's customer id, taken from the stored row
 *  (provisioned for this userId) and never from the request. */
export async function runDetectionQuery(userId: string, kql: string): Promise<DetectionQueryResult> {
  const c = azureCfg();
  if (!configured(c)) return { ok: false, detail: "Detections are not configured." };
  const q = (kql ?? "").trim();
  if (!q) return { ok: false, detail: "Write a query first." };
  if (q.length > DETECTION_KQL_MAX) return { ok: false, detail: `Query is too long (max ${DETECTION_KQL_MAX} characters).` };

  const row = await loadStudentWorkspace(userId);
  if (!row?.workspaceCustomerId) return { ok: false, detail: "Your workspace is not ready yet. Start your lab first." };

  const token = await mintToken(c, "logs");
  if (!token) return { ok: false, detail: "Could not reach the logs service." };

  const res = await arm(token, "POST", `https://api.loganalytics.io/v1/workspaces/${row.workspaceCustomerId}/query`, { query: q });
  if (!res.ok) return { ok: false, status: res.status, detail: armErrorDetail(res.body, res.status, "query") };
  const table = (res.body as { tables?: Array<{ columns?: Array<{ name?: string }>; rows?: unknown[][] }> })?.tables?.[0];
  const columns = (table?.columns ?? []).map((col) => col.name ?? "");
  const rows = table?.rows ?? [];
  return { ok: true, count: rows.length, columns, rows };
}

/** The student's existing scheduled rules in their workspace, to bound the
 *  per-student quota and back the console's rule list. */
async function listDetectionRuleIds(token: string, wsId: string): Promise<string[]> {
  const res = await arm(token, "GET", `${ARM}${wsId}/providers/Microsoft.SecurityInsights/alertRules?api-version=${API.sentinel}`);
  if (!res.ok) return [];
  const value = (res.body as { value?: Array<{ name?: string }> })?.value ?? [];
  return value.map((r) => r.name).filter((n): n is string => typeof n === "string");
}

/** Deploy (or update) the student's authored rule as a real Sentinel scheduled
 *  analytics rule in their own workspace. */
export async function deployDetectionRule(userId: string, input: Partial<DetectionInput>): Promise<DetectionResult> {
  const c = azureCfg();
  if (!configured(c)) return { ok: false, detail: "Detections are not configured." };
  const valid = validateDetection(input);
  if (!valid.ok) return { ok: false, detail: valid.detail };
  const { name, kql, severity } = valid.value;

  const row = await loadStudentWorkspace(userId);
  if (!row?.workspaceResourceId) return { ok: false, detail: "Your workspace is not ready yet. Start your lab first." };

  const token = await mintToken(c, "arm");
  if (!token) return { ok: false, detail: "Could not reach Azure." };

  const wsId = wsResourceId(c, userId);
  const ruleId = ruleIdFor(userId, name);

  // Quota: count existing rules before creating a new one. Updating a name that
  // already exists reuses its id, so it does not count against the ceiling.
  const existing = await listDetectionRuleIds(token, wsId);
  if (!existing.includes(ruleId) && existing.length >= DETECTION_RULE_QUOTA) {
    return { ok: false, detail: `You already have ${DETECTION_RULE_QUOTA} rules. Delete one to add another.` };
  }

  const res = await arm(token, "PUT", `${ARM}${wsId}/providers/Microsoft.SecurityInsights/alertRules/${ruleId}?api-version=${API.sentinel}`, {
    kind: "Scheduled",
    properties: {
      displayName: name,
      description: "Authored in PurveX Range.",
      enabled: true,
      query: kql,
      queryFrequency: "PT1H",
      queryPeriod: "PT1H",
      triggerOperator: "GreaterThan",
      triggerThreshold: 0,
      severity,
      suppressionEnabled: false,
      suppressionDuration: "PT1H",
    },
  });
  if (!res.ok) return { ok: false, status: res.status, detail: armErrorDetail(res.body, res.status, "deploy") };
  return { ok: true, status: res.status, ruleId };
}

/** Delete one of the student's rules from their own workspace. */
export async function deleteDetectionRule(userId: string, ruleId: string): Promise<DetectionResult> {
  const c = azureCfg();
  if (!configured(c)) return { ok: false, detail: "Detections are not configured." };
  if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(ruleId)) {
    return { ok: false, detail: "Unknown rule." };
  }
  const row = await loadStudentWorkspace(userId);
  if (!row?.workspaceResourceId) return { ok: false, detail: "Your workspace is not ready yet." };
  const token = await mintToken(c, "arm");
  if (!token) return { ok: false, detail: "Could not reach Azure." };
  const wsId = wsResourceId(c, userId);
  const res = await arm(token, "DELETE", `${ARM}${wsId}/providers/Microsoft.SecurityInsights/alertRules/${ruleId}?api-version=${API.sentinel}`);
  return res.ok || res.status === 204 ? { ok: true } : { ok: false, status: res.status, detail: `delete failed (${res.status})` };
}
