/**
 * Does a Phase 2 case plant's output actually grade?
 *
 *   npm run check:case
 *
 * Each live week's plant (public/lab-scripts/cases/Case-Week<n>.ps1) writes a run
 * record on the pod; the server validates it, stores it and grades the student's
 * ten flags against it. This check builds the record each plant is designed to
 * emit and runs it through the real contract -- validate, then grade a perfect
 * answer sheet (all ten right), then grade a wrong one (none right) -- so a plant
 * whose output the server cannot read, or that grades its own answers wrong, is
 * caught here rather than on a student's lab. It cannot prove the PowerShell
 * observes these values on a real DC; only a lab run does that. It proves the two
 * sides agree on the contract between them.
 *
 * Pure types and arithmetic, no database and no lab.
 */
import { isCaseRunRecord, isFlagMap, flagList, FLAG_IDS, type CaseRunRecord } from "@/lib/soc-case-record";
import { gradeCase, acceptedFlagAnswers } from "@/lib/academy-case-runs";

let failures = 0;
function t(name: string, ok: boolean, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "\x1b[32mok  \x1b[0m" : "\x1b[31mFAIL\x1b[0m"}  ${name}${detail ? `  (${detail})` : ""}`);
}

const stamp = { plantedAt: "2026-12-27T14:00:00.000Z", finishedAt: "2026-12-27T14:01:00.000Z" };

// The records the three flag-map plants are built to emit. Values match the
// Case-Week<n>.ps1 scripts; the observed ones (hash, time, count) stand in for
// what the pod reports.
const WEEK0: CaseRunRecord = {
  week: 0, variant: "R-1096-L", actor: "nadia.farouk", host: "DC01",
  commands: ["Finance\\Q3_close_checklist.txt", "Finance\\Vendor_contacts_2026.txt", "Finance\\LedgerLine_Remittance_Update.txt"],
  tactic: "Defense Evasion", tacticId: "TA0005", burstStart: "23:52",
  flags: {
    f1: ["LedgerLine_Remittance_Update.txt"], f2: ["23:52"], f3: ["nadia.farouk"], f4: ["3"],
    f5: ["DC01"], f6: ["Finance"], f7: ["txt"], f8: ["11"], f9: ["outside"], f10: ["Masquerading", "T1036"],
  },
  ...stamp,
};

const WEEK2: CaseRunRecord = {
  week: 2, variant: "R-1074-L", actor: "MailGateway.exe", host: "DC01",
  commands: ["WealthManagement\\Q3_Rebalance_Summary.iso", "-> Q3_Rebalance_Summary.lnk -> rundll32.exe update.dll,Start", "-> update.dll  (hidden)", "-> Q3_Rebalance_Summary.pdf  (decoy)"],
  tactic: "Resource Development", tacticId: "TA0042", burstStart: "08:31",
  flags: {
    f1: ["iso"], f2: ["rundll32.exe", "rundll32"], f3: ["A1B2C3D4"], f4: ["3", "three"], f5: ["pdf", ".pdf"],
    f6: ["update.dll", "updatedll"], f7: ["mark of the web", "motw"], f8: ["11"], f9: ["Start"], f10: ["resource development", "TA0042"],
  },
  ...stamp,
};

const WEEK5: CaseRunRecord = {
  week: 5, variant: "R-1070-L", actor: "sam.whitfield", host: "DC01",
  commands: ["Reg set: ...\\CurrentVersion\\Run\\OneDriveSync", "Service installed: EdgeSyncSvc  (4697)", "Task created: EdgeSyncSvcRefresh  (4698)", "All three -> C:\\Users\\sam.whitfield\\AppData\\Roaming\\Microsoft\\Edge\\msupdate.exe"],
  tactic: "Persistence", tacticId: "TA0003", burstStart: "11:03",
  flags: {
    f1: ["OneDriveSync"], f2: ["3", "three"], f3: ["EdgeSyncSvc"], f4: ["msupdate.exe", "msupdateexe"], f5: ["EdgeSyncSvcRefresh"],
    f6: ["4697"], f7: ["4698"], f8: ["appdata", "%appdata%", "user profile", "profile"], f9: ["13"], f10: ["persistence", "TA0003"],
  },
  ...stamp,
};

const WEEK3: CaseRunRecord = {
  week: 3, variant: "R-1074-D1", actor: "sam.whitfield", host: "DC01",
  commands: ["msedge.exe -> secure-purvex-docs.com", "Blob write: Downloads\\Q3_Rebalance_Summary.iso", "Zone.Identifier ZoneId=3 - secure-purvex-docs.com", "Mounted: Q3_Rebalance_Summary.iso"],
  tactic: "Initial Access", tacticId: "TA0001", burstStart: "09:04",
  flags: {
    f1: ["msedge.exe", "msedge"], f2: ["secure-purvex-docs.com", "securepurvexdocscom"], f3: ["2026-11-03", "20261103"], f4: ["1", "one"], f5: ["iso"],
    f6: ["3", "zoneid3"], f7: ["html smuggling", "htmlsmuggling", "smuggling"], f8: ["15"], f9: ["Downloads"], f10: ["initial access", "ta0001"],
  },
  ...stamp,
};

const WEEK4: CaseRunRecord = {
  week: 4, variant: "R-1072-E1", actor: "sam.whitfield", host: "DC01",
  commands: ["explorer.exe -> rundll32.exe update.dll,Start", "rundll32.exe -> powershell.exe -enc <base64>", "powershell.exe -> GET http://185.244.25.17/msupdate.exe  (named in the decoded command)", "msupdate.exe written to %TEMP%"],
  tactic: "Execution", tacticId: "TA0002", burstStart: "08:12",
  flags: {
    f1: ["sam.whitfield", "samwhitfield"], f2: ["powershell.exe", "powershell"], f3: ["185.244.25.17", "1852442517"], f4: ["msupdate.exe", "msupdateexe"], f5: ["explorer.exe", "explorer"],
    f6: ["update.dll", "updatedll"], f7: ["-enc", "enc", "encodedcommand", "-encodedcommand"], f8: ["%temp%", "temp"], f9: ["1"], f10: ["execution", "TA0002"],
  },
  ...stamp,
};

const WEEK7: CaseRunRecord = {
  week: 7, variant: "R-1076-A1", actor: "svc-reports", host: "DC01",
  commands: ["Sysmon 10: msupdate.exe -> lsass.exe  (0x1410, handle only)", "4662: replication read requested by svc-reports  (1131f6aa, no secrets)", "Staged: C:\\PurveX\\Staging\\finance-export.7z", "-> mega-sync.io  (upload, loopback-mapped)"],
  tactic: "Exfiltration", tacticId: "TA0010", burstStart: "11:03",
  flags: {
    f1: ["msupdate.exe", "msupdateexe"], f2: ["4662"], f3: ["finance-export.7z", "financeexport7z"], f4: ["mega-sync.io", "megasyncio"], f5: ["lsass.exe", "lsass"],
    f6: ["svc-reports", "svcreports"], f7: ["10"], f8: ["staging", "purvexstaging"], f9: ["7z"], f10: ["exfiltration", "TA0010", "exfil"],
  },
  ...stamp,
};

// Week 1 still writes the pre-flags shape. It must keep validating and grading.
const WEEK1_LEGACY: CaseRunRecord = {
  week: 1, variant: "R-1073-C", actor: "a.lindqvist", host: "DC01",
  commands: ["LDAP (objectClass=user)", "LDAP (objectClass=group)", "LDAP member of Domain Admins"],
  objectCount: 1842, firstObjectClass: "user", targetGroup: "Domain Admins",
  auditEventId: 4662, signInEventId: 4624, tactic: "Discovery", tacticId: "TA0007", burstStart: "08:47",
  ...stamp,
};

const flagMapWeeks: Array<[string, CaseRunRecord]> = [["week 0", WEEK0], ["week 2", WEEK2], ["week 3", WEEK3], ["week 4", WEEK4], ["week 5", WEEK5], ["week 7", WEEK7]];

console.log("--- the record each plant emits is readable ---");
for (const [name, rec] of flagMapWeeks) {
  t(`${name}: record validates`, isCaseRunRecord(rec));
  t(`${name}: carries a complete flag map`, isFlagMap(rec.flags));
}
t("week 1 (legacy shape) still validates", isCaseRunRecord(WEEK1_LEGACY));
t("week 1 carries no flag map", !isFlagMap(WEEK1_LEGACY.flags));

console.log("\n--- a plant's own answers all grade correct ---");
function perfectSheet(rec: CaseRunRecord): Record<string, string> {
  const accepted = acceptedFlagAnswers(rec);
  const sheet: Record<string, string> = {};
  for (const id of FLAG_IDS) sheet[id] = accepted[id]?.[0] ?? "";
  return sheet;
}
for (const [name, rec] of [...flagMapWeeks, ["week 1", WEEK1_LEGACY] as [string, CaseRunRecord]]) {
  const r = gradeCase(rec, perfectSheet(rec));
  t(`${name}: ten of ten, passed`, r.correct === 10 && r.total === 10 && r.passed, `correct ${r.correct}/${r.total}`);
  // Every flag has at least one accepted answer: no silent "undefined" key.
  const accepted = acceptedFlagAnswers(rec);
  t(`${name}: every flag has an accepted answer`, FLAG_IDS.every((id) => (accepted[id]?.length ?? 0) > 0));
}

console.log("\n--- wrong answers do not pass ---");
for (const [name, rec] of [...flagMapWeeks, ["week 1", WEEK1_LEGACY] as [string, CaseRunRecord]]) {
  const junk: Record<string, string> = {};
  for (const id of FLAG_IDS) junk[id] = "definitely-not-the-answer";
  const r = gradeCase(rec, junk);
  t(`${name}: none correct, not passed`, r.correct === 0 && !r.passed, `correct ${r.correct}`);
  // The literal string "undefined" is never silently accepted.
  const u: Record<string, string> = {};
  for (const id of FLAG_IDS) u[id] = "undefined";
  const ru = gradeCase(rec, u);
  t(`${name}: "undefined" is never a right answer`, ru.correct === 0, `correct ${ru.correct}`);
}

console.log("\n--- a flag that serialized as a bare string still works ---");
// Windows PowerShell can collapse a single-element array to a scalar in JSON.
// A record where some flags came back as strings must still validate and grade.
const collapsed = JSON.parse(JSON.stringify(WEEK0)) as CaseRunRecord & { flags: Record<string, unknown> };
collapsed.flags.f1 = (WEEK0.flags!.f1 as string[])[0]; // "LedgerLine_Remittance_Update.txt"
collapsed.flags.f6 = (WEEK0.flags!.f6 as string[])[0]; // "Finance"
t("collapsed-flag record validates", isCaseRunRecord(collapsed));
{
  const r = gradeCase(collapsed, perfectSheet(collapsed));
  t("collapsed-flag record grades ten of ten", r.correct === 10 && r.passed, `correct ${r.correct}`);
}

console.log("\n--- host answers accept the friendly name ---");
for (const [name, rec] of flagMapWeeks) {
  const accepted = acceptedFlagAnswers(rec);
  const hostFlags = FLAG_IDS.filter((id) => flagList(rec.flags?.[id]).some((a) => a.toLowerCase() === rec.host.toLowerCase()));
  for (const id of hostFlags) {
    t(`${name}: ${id} accepts "dc01"`, (accepted[id] ?? []).some((a) => a.toLowerCase() === "dc01"));
  }
  if (hostFlags.length === 0) t(`${name}: (no host flag to check)`, true);
}

console.log(`\n${failures === 0 ? "\x1b[32mall case-contract checks passed\x1b[0m" : `\x1b[31m${failures} failed\x1b[0m`}`);
process.exit(failures === 0 ? 0 : 1);
