# Phase 2 SOC Center — enterprise build plan (live cases)

Status: **design only — not built.** This is the execution plan for turning the
Phase 2 SOC Center from a sample-data preview into a live system: real attack
telemetry generated on each student's own lab, a per-student run record, and
server-side grading of flag answers against that record.

It is the companion to [`phase2-lab-telemetry-spec.md`](./phase2-lab-telemetry-spec.md),
which defines *what telemetry each week must plant*. This document defines *the
system that generates it, remembers it, grades it, and serves it*. Build the
telemetry spec's lab changes as part of Phase B below; do not duplicate its
per-week table here — read it alongside this.

> **How to use this doc (fresh session):** read this top to bottom, then read the
> files named in §12, then start at Phase A in §8. Settle the open decisions in
> §9 with the user before writing code in the phase that depends on them.

---

## 1. Goal and non-goals

**Goal.** A student opens a week's case in the console, Range runs that week's
attack on *their* lab, the real events land in *their* Sentinel workspace, the
student hunts them with KQL, and the console grades each flag answer against what
the attack actually did on that student's lab.

**Non-goals (keep out of scope for this build).**
- No change to Phase 1 content or its existing `Incident-*.ps1` scripts beyond
  what the telemetry spec requires.
- No offensive tooling shipped. Telemetry is seeded with built-in commands and
  named benign test files, exactly as the current build script already does
  (`Invoke-PurvexNetworkLogon`, `Ensure-KerberoastingTickets`). See §6.
- No live Defender/Sentinel *response* actions (isolate, disable) driven from the
  console. The student practices the decision; containment stays simulated.

---

## 2. Current state (what is already done)

- **Pipeline proven end-to-end.** Arc-connected lab machines → AMA → DCR →
  Log Analytics workspace, Sysmon logging (events 1, 3), events visible in the
  workspace. This was the hard prerequisite and it works.
- **Console runs on sample data.** `SocMission` reads a `SocCaseDef`; the real
  week page mounts it with `preview` so `sim` is true and the sample answers show.
  Wiring in `src/components/academy/soc-case-preview.tsx`
  (`<SocMission preview caseDef={WEEK_CASES[week] ?? CASE_DEMO} ... />`), mounted
  from `src/app/academy/phase-2/[slug]/case/page.tsx`.
- **Case content is final and SME-reviewed.** 9 cases (DEMO + Weeks 0–7) in
  `soc-cases.tsx` / `soc-cases-weeks.tsx`, each with 10 flags, per-variant
  `answers` and a `answerHint` in flag order. These `answers` maps become the
  grading truth (see §4C).
- **Sysmon-widen edit staged.** `Ensure-Sysmon` in `Build-Environment.ps1` is
  edited to emit 1/3/10/11/13/15/22 (verified, uncommitted, **unsigned**).
  Blocked on the signing key (§9).
- **Telemetry spec written.** Per-week plant + audit subcategories + Sysmon
  additions in `phase2-lab-telemetry-spec.md`.

---

## 3. System architecture

```
 student opens case
        │
        ▼
 ┌─────────────────┐   start case    ┌──────────────────────┐
 │  Console (web)  │ ──────────────▶ │  Case orchestrator    │
 │  SocMission     │                 │  (API + run record)   │
 └─────────────────┘                 └──────────┬───────────┘
        ▲   │ submit flag                        │ dispatch (SSM, hash-pinned)
        │   ▼                                    ▼
 ┌─────────────────┐   grade        ┌──────────────────────┐
 │  Grading engine │ ◀───────────── │  Student lab pod      │
 │  (server-side)  │                │  Case-<week>.ps1      │
 └────────┬────────┘                │  seeds benign telem.  │
          │ reads expected          └──────────┬───────────┘
          ▼                                     │ Sysmon/Security
 ┌─────────────────┐                            ▼
 │   Run record    │                 ┌──────────────────────┐
 │ (source of truth)│◀── records what│  Student Sentinel     │
 └─────────────────┘   it planted    │  workspace (hunt here)│
                                     └──────────────────────┘
```

Four subsystems: **(A) attack generation**, **(B) run record**, **(C) grading**,
**(D) console wiring**, on top of **(E) provisioning**. Built in that dependency
order (see §8).

**Key design decision — grade against the run record, not live KQL.** The student
*hunts* in real Sentinel (authentic). The grader checks their submitted answer
against the **run record's known expected values** for that student's variant —
not against a live Sentinel re-query. This avoids penalizing students for
ingestion latency, dropped events, or workspace quirks, and keeps grading
deterministic and fast. Sentinel is where they find the answer; the run record is
what "correct" means.

---

## 4. Components

### A. Attack generation ("the commands")

One script per week, `Case-<week>.ps1` (mirrors the existing `Incident-*.ps1`
pattern), dispatched to the student's pod over **SSM with a hash-pinned command**,
exactly as `academy-hosted.ts` already dispatches `Incident-*.ps1` today (the
expected SHA rides the SSM channel; see the signing script's comments and
`src/lib/academy-hosted.ts`).

- **Input:** student id, case/week, **variant** (chosen by the run record at
  start), and the seed values for that variant (account names, file names, hashes,
  IPs, domains, timings) — ideally the *same* values the console variants already
  use, so the story is consistent.
- **Behavior:** first enable the audit subcategories + SACL this week needs
  (§9.2), so the Security events can exist; then seed the week's telemetry per
  `phase2-lab-telemetry-spec.md` (benign, built-in commands + named test files).
  Idempotent: re-running a case re-seeds cleanly.
- **Output:** on success, report back to the orchestrator exactly what it planted,
  which becomes the run record's expected answers (§4B). Do **not** rely on
  reading it back from Sentinel to know what it did — the script *knows*, so it
  reports it.
- **Register hashes:** every new `Case-<week>.ps1` must be signed/hashed via
  `npm run sign:lab-script` so `lab-script-hashes.ts` covers it and the pod will
  run it (see §7).

### B. Run record (source of truth)

Per-student, per-case state. Suggested store: the same backend the academy
already uses for lab state (`src/app/api/academy/lab-state/` + Supabase). One
record per (student, week, attempt).

Minimum schema:

| field | meaning |
|---|---|
| `student_id` | who |
| `week` | `week-0` … `week-7` |
| `variant` | which of the 1–3 variants was run (deterministic per student) |
| `status` | `provisioning` / `ready` / `graded` / `closed` |
| `dispatched_at`, `telemetry_ready_at` | timing; `ready` after SSM success + an ingestion grace window |
| `expected` | the flag-id → accepted-answers map for this variant (from the case def's `answers`, or echoed from the attack script) |
| `submissions` | per flag: attempts, first-correct time, whether revealed |
| `score` | derived (see §4C) |

Variant selection must be **stable** per student (hash of student_id + week) so a
reload doesn't change the answers under them.

### C. Grading engine (server-side)

Move grading off the client. Today `submitFlag` runs in the browser against
`answers`; that's fine for a preview but can't be trusted live and must not ship
the answers to the client.

- **Endpoint:** `POST /api/academy/phase-2/grade` → `{ week, flagId, guess }`,
  authed to the student; looks up their run record, normalizes the guess with the
  **same `norm()`** the console uses today (trim, lowercase, strip
  `gtf{...}`, strip `\s._\-/\\`), and checks membership in `expected[flagId]`.
- **Response:** correct/incorrect, attempts left, and on correct the `log`
  line to show. Never return the full answer set.
- **Scoring:** define once (e.g. per-flag points, minus penalty per wrong attempt
  or per reveal; 10 flags/week). Record to the run record; surface a case/phase
  score. Keep `check:grading` (the existing harness) as the sample-data guard; the
  live grader reuses the same `answers` data so the two never diverge.
- **Reveal/hint:** the "Reveal" feature must call the server too (it currently
  reads `answerHint.split(" · ")[idx]` client-side); gate it and record it as a
  scoring penalty.

### D. Console wiring (off sample data)

- Add a non-preview mount: `SocMission` fetches the student's **live case
  instance** (variant + status) instead of taking `caseDef` with sample answers.
  Keep `preview` working for dev/marketing.
- Replace client-side `submitFlag`/reveal with calls to §4C.
- Case lifecycle in the UI: **Start case** → show "preparing your lab" while the
  attack dispatches and telemetry ingests (`provisioning` → `ready`), then open the
  hunt. Handle the ingestion grace window explicitly so a student doesn't hunt an
  empty workspace.
- `sim`/`.sm-demo-ans` sample chips must be hidden when live.

### E. Provisioning

- **Workspace model (decision, §9):** per-student workspace (Terraform, per the
  Sentinel pipeline plan in memory) vs one shared workspace keyed by machine.
  Per-student is cleaner for isolation and grading but costs more and is more infra.
- **Portal access:** hunting is in the **Defender portal** (Sentinel's Azure-portal
  UI retires 2027-03-31). **Azure Lighthouse/GDAP delegation is not supported for
  Sentinel data in the Defender portal** — if multi-tenant delegation was the plan,
  use Entra B2B instead. Settle before building provisioning.
- **DCRs:** the telemetry spec lists the channels (Security, Sysmon/Operational,
  + DS Access and DNS where a week needs them). Template the DCRs in the same IaC.

---

## 5. APIs and data contracts (to design in Phase C/D)

- `POST /api/academy/phase-2/case/start` → `{ week }` ⇒ creates/returns the run
  record, picks the variant, dispatches `Case-<week>.ps1`, returns `status`.
- `GET  /api/academy/phase-2/case?week=` ⇒ run record status + per-flag progress
  (never the answers).
- `POST /api/academy/phase-2/grade` ⇒ see §4C.
- `POST /api/academy/phase-2/reveal` ⇒ returns one hint, records the penalty.
- All authed to the student; all answer data stays server-side.

---

## 6. Security and safety model (non-negotiable)

- **Student's own isolated lab only.** Attacks run only on the pod/lab that
  belongs to the authenticated student. Never cross-tenant, never shared infra.
- **No offensive tooling shipped.** Telemetry is representative, seeded with
  built-in Windows commands and named benign files (the Week 2 DLL is a known-benign
  / EICAR-style file with a recorded hash, per the telemetry spec). This matches
  how Phase 1 already seeds Kerberoast/DCSync tickets.
- **Signed + hash-pinned delivery.** Every `Case-<week>.ps1` is covered by
  `lab-script-hashes.ts` and dispatched with its expected hash over SSM; the
  self-updating build script stays signed (§7). A script the deployment didn't
  ship won't run.
- **Grading answers never reach the client.** Server-side only.
- **Authorization framing.** This is authorized security training on
  purpose-built isolated labs — the legitimate, in-scope use. Keep it that way:
  no capability that works outside a student's own lab.

---

## 7. Sign / deploy sequence (every lab-script change)

1. Edit `frontend/public/lab-scripts/Build-Environment.ps1` and/or add
   `Case-<week>.ps1`.
2. Run `npm run sign:lab-script` **on the machine with the key**
   (`~/.purvex/lab-signing-key.xml`). It re-signs, bumps `$PurvexScriptVersion`,
   regenerates `lab-script-hashes.ts`, and syncs the lesson copy.
3. `npm run check:lab-script` must pass (it blocks deploy on a stale sig/hash).
4. Commit the `.ps1`, the `.sig`, `lab-script-hashes.ts`, and the lesson md
   together. Deploy.

The Sysmon-widen edit (already staged) is the first thing through this pipe.

---

## 8. Build phases (ordered, with exit criteria)

- **Phase A — sensors live.** Sign + ship the Sysmon-widen edit
  (events 1/3/10/11/13/15/22 + SHA256 hashing). Audit subcategories are **not**
  enabled here — they are enabled per-case in Phase B so INC-1080 stays intact
  (§9.2). *Exit:* a manual test plant on one lab produces Sysmon 10/11/13/15/22
  (with SHA256) in the workspace.
  **Status (2026-12-23): DONE.** Signed widened v43 is live on `main`/production
  (`Build-Environment.ps1` + `.sig`, byte-verified). A manual plant on the Week 0
  lab produced Sysmon 1/3/5/10/11/12/13/15/22 (SHA256) in Sentinel — confirmed
  flowing end to end.
  **Table-routing finding (acts on the whole build):** on this tenant the DCR
  routes the `Microsoft-Windows-Sysmon/Operational` channel into the
  **`SecurityEvent`** table, **not** `Event`. Verified: a `SecurityEvent | summarize
  count() by EventID` showed Sysmon IDs (1/3/5/10/11/12/13/15/22) alongside the
  native Security-log IDs (4624/4634/4672/4662/4697/4698/...). Consequences:
  1. The per-student DCR template (Phase E / Terraform) must replicate this — add
     the Sysmon XPath data source so every workspace carries Sysmon. A workspace
     missing it silently drops all Sysmon telemetry (symptom: `SecurityEvent` has
     Security-log IDs but no Sysmon IDs; `Event` is empty; Heartbeat healthy).
  2. **Every case KQL that queries the `Event` table for Sysmon must be retargeted
     to `SecurityEvent` before live grading (Phase C/D)** — and the Sysmon column
     shapes checked (`RenderedDescription`, `Source`, `DestinationIp`, `QueryName`
     may differ from `Event`-table columns in `SecurityEvent`). These are harmless
     today (cases run on sample data) but will return nothing against the real
     pipeline. Files + lines referencing `Event` for Sysmon:
     - `frontend/src/components/academy/soc-cases.tsx` — Week 1 (CASE_WEEK1):
       lines ~179-186 (EventID 1). (CASE_DEMO at ~397-404 already uses
       `SecurityEvent` for 4662/4624 — fine.)
     - `frontend/src/components/academy/soc-cases-weeks.tsx` — Week 2 (~137-144,
       ID 11), Week 3 (~266-273, ID 11), Week 4 (~411-418, ID 11/15), Week 5
       (~557-564, ID 1), Week 5 service-install join (~702-710, mixes
       `SecurityEvent` 4697/4698 — keep — with `Event` ID 13 — retarget), Week 6
       (~848-859, ID 3/22), Week 7 (~997-1004, `Event` ID 10/11 — retarget — plus
       `SecurityEvent` 4662 — keep).
- **Phase B — attack generation.** Write `Case-<week>.ps1` per the telemetry spec,
  one week at a time (start with Week 0 or Week 1). Each script **first enables the
  audit subcategories + SACL its week needs** (Weeks 1/7: Directory Service Access
  + the domain-head SACL for 4662; Week 5: Security System Extension for 4697 and
  the scheduled-task audit for 4698), idempotently, then seeds telemetry and
  dispatches via SSM, hash-pinned. *Exit:* running a week's script on a test lab
  yields exactly the events that week's flags ask about — Security events included
  — and the script reports what it planted.
- **Phase C — run record + grading.** Build the run record store, variant
  selection, and the server-side grade/reveal endpoints. *Exit:* a scripted
  end-to-end test submits each flag and gets correct grading against the record.
- **Phase D — console wiring.** Live mount, lifecycle UI, swap client grading for
  the API. *Exit:* a student account can start a case, hunt real data, and be
  graded, for one week, start to finish.
- **Phase E — roll across weeks + provisioning.** Repeat B–D for all weeks;
  finalize the workspace/provisioning model; template DCRs in IaC.
- **Phase F — drill realignment.** Rewrite each week's `challenge-*.md` drills to
  the real telemetry (per the telemetry spec's closing note).

Ship week by week behind a flag; don't flip all eight at once.

---

## 9. Open decisions (settle with the user before the dependent phase)

1. **Signing key** (blocks Phase A): is `~/.purvex/lab-signing-key.xml` on another
   machine (just sign there), or lost / pre-launch (rotate — new keypair, swap the
   public key in the script + lesson, re-sign, re-provision pods)? Rotation breaks
   existing pods' self-update until they're re-provisioned.
2. **Audit vs challenge conflict — RESOLVED (2026-12-23).** The base lab build
   (`Build-Environment.ps1`) keeps Directory Service Access auditing **off**, so
   INC-1080 still teaches the student to enable it. Phase 2's 4662/4697/4698 are
   enabled **per-case** by each `Case-<week>.ps1` at case start (§4A, Phase B),
   scoped to the weeks that need them (1, 5, 7). Phase ordering makes this safe: a
   student reaches Phase 2 after finishing Phase 1's INC-1080, so 4662 is already
   something they have turned on. Phase B notes: 4662 also needs a SACL on the
   domain head (telemetry spec), which the Case script sets idempotently; keep the
   INC-1080 check tolerant of 4662 already being on, for the rare out-of-order
   student.
3. **Workspace model** (blocks Phase E): per-student Terraform workspace vs shared.
   Cost and isolation tradeoff.
4. **Grading source of truth:** confirm "grade against run record" (recommended)
   vs live Sentinel re-query. This plan assumes the record.
5. **Ingestion grace window:** how long the UI waits between dispatch and "ready"
   (Sysmon→AMA→DCR latency is typically minutes). Pick a value and show progress.
6. **Cost/quota:** the telemetry spec caps FileCreate scope for a 0.5 GB/day
   workspace cap; confirm the cap and per-student cost at scale.

---

## 10. Testing and acceptance

- **Per week:** run `Case-<week>.ps1` on a test lab → confirm the exact events the
  flags reference appear → submit each flag's known-good answer via the grade API →
  all 10 grade correct; submit a wrong answer → penalized; reveal → penalized.
- **End-to-end:** a real student account starts the case, sees "preparing," hunts
  in the Defender portal, and is graded. No answer data in any client response.
- **Regression:** `check:grading` and `check:lab-script` stay green; the preview
  path still works for dev/marketing.

---

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Ingestion latency makes the workspace look empty when the hunt opens | Explicit grace window + progress UI (§9.5); `telemetry_ready_at` gate |
| Answers leak to the client | Server-side grading only (§4C, §6) |
| A benign seed is flagged by Defender/AV on the lab | Use known-benign/EICAR-style artifacts with recorded hashes; document expected AV behavior |
| Key rotation breaks existing pods | Prefer signing with the existing key; if rotating, re-provision pods (§9.1) |
| Per-student workspace cost at scale | Confirm cap + model in Phase E before rollout |
| Stale/unsigned lab script silently not updating pods | `check:lab-script` in CI blocks deploy (§7) |

---

## 12. References (read these in the fresh session)

- `docs/phase2-lab-telemetry-spec.md` — per-week telemetry to plant.
- `frontend/src/components/academy/soc-mission.tsx` — the console; `submitFlag`,
  `norm()`, reveal, `preview`/`sim`.
- `frontend/src/components/academy/soc-cases.tsx`, `soc-cases-weeks.tsx` — case
  defs, per-variant `answers` / `answerHint` (the grading truth).
- `frontend/src/components/academy/soc-case-preview.tsx`,
  `frontend/src/app/academy/phase-2/[slug]/case/page.tsx` — current mount.
- `frontend/src/app/api/academy/lab-state/` — existing lab-state API + store
  pattern for the run record.
- `frontend/src/lib/academy-hosted.ts` — SSM dispatch + hash-pinned command
  pattern for lab scripts.
- `frontend/public/lab-scripts/Build-Environment.ps1`, `Incident-*.ps1`,
  `scripts/sign-lab-script.ps1`, `src/lib/lab-script-hashes.ts` — lab script +
  signing/hash chain.
- Memory: "Sentinel pipeline plan", "Phase 2 = kill chain weeks", "Lab script
  signing", "Cases, not challenges".
```
