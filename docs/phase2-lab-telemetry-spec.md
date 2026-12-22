# Phase 2 lab-telemetry spec (for the live cases / drill realignment)

Status: **design only — not built.** The Phase 2 console cases (soc-cases.tsx,
soc-cases-weeks.tsx) now run realistic ATT&CK scenarios on **sample data**. This
spec is what a lab-script change must plant so the student's **own lab** produces
the matching telemetry, which then lets:

1. the per-week **drills** (challenge-*.md) be rewritten to the same scenarios, and
2. the console switch from preview/sample data to the student's real Sentinel.

Every change below is to `frontend/public/lab-scripts/Build-Environment.ps1`, which is
**signed**: after editing, the user runs `npm run sign:lab-script` on their main
laptop and bumps the version, or pods reject it. The key is not on the build machine.
Seed benignly, the way the script already does (e.g. `Invoke-PurvexNetworkLogon`,
`Ensure-KerberoastingTickets`) — no offensive tooling is shipped; the lab generates
representative events with built-in commands and real, named test files.

Azure side (one data collection rule per workspace) must forward: the **Security**
log, **Sysmon/Operational**, and (new) **Directory Service** + **DNS** where a week
needs them. See `docs`/the Sentinel pipeline plan in memory for provisioning.

## Audit subcategories to enable (auditpol) — several are off by default
- **Directory Service Access** (4662) — Weeks 1 and 7. GUID `0CCE923B`. Needs a SACL
  on the domain head (audit "Read all properties" / "Replicating Directory Changes").
- **Other Object Access Events** (4698 scheduled task) — Week 5. Already referenced
  for INC-1080 groundwork.
- **Process Creation** (4688) + Sysmon 1 — Weeks 4, 5 (already on for Sysmon).
- **Security Group Management** (4728) — already on.

## Sysmon config additions (the lab's config is currently ProcessCreate + NetworkConnect only)
Add event types: **FileCreate (11)**, **FileCreateStreamHash (15, with SHA256)**,
**RegistryEvent (13)**, **ProcessAccess (10)**, **DnsQuery (22)**, and enable
**HashAlgorithms=SHA256** globally. Scope FileCreate to the share + staging paths
and %APPDATA% to keep volume under the 0.5 GB/day cap.

## Per week — console scenario → telemetry the lab must produce

| Week | Scenario (console) | Plant / enable | Key events | Flag answers come from |
|---|---|---|---|---|
| 1 Recon | SharpHound-style AD enumeration | Enable DS Access audit (SACL + 4662). Seed a benign enumeration: a loop of `Get-ADObject -Filter *` / `Get-ADGroupMember "Domain Admins"` run as a seeded non-admin user from a named workstation | 4662 burst, 4624 (source host) | account, source host, object count, target group |
| 2 Weaponization | ISO + LNK → rundll32 + hidden DLL + decoy | Drop a **real ISO** on the WealthManagement share holding a benign LNK (target `rundll32.exe harmless.dll,Start`), a benign DLL (EICAR-style/known-benign, recorded SHA256) and a decoy PDF | Sysmon 11 (+15 hashes) | container type, LNK target, DLL SHA256, file count |
| 3 Delivery | HTML smuggling writes the ISO via the browser | Seed a browser-written file with ZoneId=3 and a lookalike HostUrl in its Zone.Identifier; repeat on 2–3 seeded hosts | Sysmon 11 + 15 | writer process, source domain, date, host count |
| 4 Exploitation | explorer → rundll32 → powershell -enc → download | Seed the chain with built-ins: a benign rundll32 that starts `powershell -enc <base64 of a benign download>` to a seeded sinkhole; write the "stage" file to %TEMP% | Sysmon 1 (parent/child), 3 | account, child proc, download host, stage file |
| 5 Installation | Run key + service + task, all → one payload | Set a Run value, install a benign service (7045), create a task (4698), all pointing at a benign exe under %APPDATA% | Sysmon 13, Security 7045 + 4698 | run-key name, count, service name, payload |
| 6 C2 | jittered beacon + DNS fallback | Seed a benign beacon (irregular intervals to a seeded host:port) and a burst of TXT lookups to a seeded domain | Sysmon 3 + 22 | dest, port, avg interval, DNS domain |
| 7 Actions | LSASS handle → DCSync → stage → exfil | Enable DS Access audit; seed a ProcessAccess to lsass.exe (benign reader), a 4662 with the replication GUID by a seeded service account, an archive in `C:\PurveX\Staging`, and a connection to a seeded host | Sysmon 10, Security 4662, Sysmon 11 + 3 | dumper proc, 4662, archive, destination |

Notes:
- Keep the cross-week identities consistent with the console variants where it helps
  the story, but the drills are per-week and need only their own week's telemetry.
- Week 0 (The First Alert) and Week 2 stay single-sample (no shuffle) — they are an
  intro and a static-analysis case. Weeks 1, 3–7 carry 3 shuffled variants in the
  console; the live version derives the student's variant from the run record.
- After the lab plants each week's telemetry, rewrite that week's `challenge-*.md`
  briefing + 8 drills to hunt it, and update the console case's `caseHref`/preview to
  read the student's workspace instead of sample data.
