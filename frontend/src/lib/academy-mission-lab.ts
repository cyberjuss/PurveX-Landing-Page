import "server-only";
import { evalCheck, type Check } from "@/lib/academy-drills";
import type { LabSnapshot } from "@/lib/academy-lab";

// Ticket Queue tickets that ask for a real change. The student cannot submit
// the answer until their own lab shows the change.

/** Objects a ticket needs in the snapshot. A lab built before the ticket existed lacks them. */
/** What must already be in the lab for a ticket to be workable. Missing any of it asks a hosted lab to replant. */
type Needs = {
  users?: string[];
  groups?: string[];
  ous?: string[];
  computers?: string[];
  tickets?: string[];
  /** Text a folder's Description must carry, for a ticket whose clue lives there. */
  ouNotes?: { ou: string; text: string }[];
};

const G = (checks: { c: Check; label: string }[], needs?: Needs) => ({ checks, needs });

const MISSION_LAB = {
  // Tickets 1-5 declare what they need too. A lab whose tickets came from a
  // repair used to have every later ticket and none of these, and with no needs
  // listed nothing ever asked for them to be planted.
  "tq-01": G([{ c: { t: "member", sam: "jamie.torres", group: "All Employees", want: true }, label: "Jamie Torres is a member of All Employees" }], { groups: ["All Employees"] }),
  "tq-02": G([
    { c: { t: "enabled", sam: "riley.kwan", want: true }, label: "riley.kwan is enabled" },
    { c: { t: "flag", sam: "riley.kwan", flag: "lockedOut", want: false }, label: "riley.kwan is not locked out" },
  ]),
  "tq-03": G([
    { c: { t: "exists", sam: "casey.reed", ou: "OU=Users,OU=IT,OU=Departments" }, label: "casey.reed is in the IT Users folder (Departments, IT, Users)" },
    { c: { t: "member", sam: "casey.reed", group: "IT Users", want: true }, label: "casey.reed exists and is a member of IT Users" },
    { c: { t: "present", sam: "old.intern" }, label: "The intern's directory record is preserved" },
    { c: { t: "enabled", sam: "old.intern", want: false }, label: "The intern account is disabled" },
    { c: { t: "member", sam: "old.intern", group: "IT Users", want: false }, label: "The intern no longer has IT Users access" },
    { c: { t: "member", sam: "svc-backup-job", group: "IT Users", want: false }, label: "svc-backup-job is no longer in IT Users" },
    { c: { t: "enabled", sam: "svc-backup-job", want: true }, label: "The backup service account remains enabled" },
  ], { users: ["old.intern", "svc-backup-job"] }),
  "tq-04": G([{ c: { t: "desc", sam: "svc-backup-job", text: "01:00-03:00" }, label: "svc-backup-job Description has the approved run window" }], {
    users: ["svc-backup-job"],
    ouNotes: [{ ou: "OU=ServiceAccounts", text: "01:00-03:00" }],
  }),
  "tq-05": G([
    { c: { t: "container", sam: "taylor.osei", ou: "OU=Users,OU=Compliance,OU=Departments" }, label: "taylor.osei is in the Compliance Users folder" },
    { c: { t: "member", sam: "taylor.osei", group: "Compliance Users", want: true }, label: "taylor.osei is in Compliance Users" },
    { c: { t: "member", sam: "taylor.osei", group: "Operations Users", want: false }, label: "taylor.osei is no longer in Operations Users" },
  ]),
  "tq-11": G(
    [
      { c: { t: "enabled", sam: "kai.mendes", want: false }, label: "kai.mendes is disabled" },
      { c: { t: "member", sam: "kai.mendes", group: "Operations Users", want: false }, label: "kai.mendes is no longer in Operations Users" },
    ],
    { users: ["kai.mendes"] }
  ),
  "tq-12": G([{ c: { t: "member", sam: "sam.whitfield", group: "Server Admins", want: false }, label: "sam.whitfield is not in Server Admins" }]),
  "tq-13": G(
    [
      { c: { t: "noexpire", sam: "noah.kim", want: false }, label: "noah.kim's password can expire again" },
      { c: { t: "enabled", sam: "noah.kim", want: true }, label: "noah.kim's account is still enabled" },
    ],
    { users: ["noah.kim"] }
  ),
  "tq-14": G(
    [{ c: { t: "computerAt", name: "FIN-LT14", ou: "OU=Workstations,OU=FinanceAccounting,OU=Departments" }, label: "FIN-LT14 is in Departments, FinanceAccounting, Workstations" }],
    { ous: ["OU=Workstations,OU=FinanceAccounting,OU=Departments"], computers: ["FIN-LT14"] }
  ),
  "tq-15": G([{ c: { t: "group", name: "Finance Reports", category: "Security" }, label: "Finance Reports is a Security group" }], { groups: ["Finance Reports"] }),
  // Hardening tickets. Nothing is planted for these: the domain ships this
  // way. The checks read the policy the student set rather than an object
  // they moved, which is the same shape the lab audit already uses.
  // A lock time of 0 means an administrator must unlock the account by hand,
  // which is stricter than 15 minutes rather than weaker. evalCheck compares
  // numerically and would read 0 as a failure, so the ticket asks for a real
  // number of minutes and the hint says so.
  "tq-21": G([
    { c: { t: "policy", key: "lockoutThreshold", min: 1, max: 10 }, label: "Accounts lock after 10 wrong passwords or fewer" },
    { c: { t: "policy", key: "lockoutDurationMin", min: 15 }, label: "A locked account stays locked for at least 15 minutes" },
    { c: { t: "policy", key: "lockoutWindowMin", min: 15 }, label: "The count of wrong passwords resets no sooner than 15 minutes" },
  ]),
  "tq-22": G([{ c: { t: "audit", sub: "Process Creation", need: "Success" }, label: "Process creation is audited for success" }]),
  "tq-23": G([{ c: { t: "logsize", minMB: 512 }, label: "The Security log holds at least 512 MB" }]),
  "tq-24": G([{ c: { t: "pso", minLength: 16, appliesTo: "IT Admins", maxLockout: 5 }, label: "A 16-character policy locking after 5 tries applies to IT Admins" }]),
  "tq-25": G([{ c: { t: "computer", name: "OPS-WKS03", enabled: false }, label: "OPS-WKS03 is disabled" }], { computers: ["OPS-WKS03"] }),
  "tq-16": G([{ c: { t: "dnsToDc", name: "files" }, label: "files resolves to the domain controller" }], { tickets: ["INC-1052"] }),
  "tq-20": G([{ c: { t: "dnsToDc", name: "payroll" }, label: "payroll resolves only to the domain controller" }], { tickets: ["INC-1056"] }),
  "tq-17": G([{ c: { t: "fwRuleOff", name: "PurveX Temp - Vendor RDP" }, label: "The vendor RDP rule is disabled or removed" }], { tickets: ["INC-1053"] }),
  "tq-18": G(
    [
      {
        c: { t: "gpoLink", gpo: "PurveX - Finance Screen Lock", ous: ["OU=FinanceAccounting,OU=Departments", "OU=Users,OU=FinanceAccounting,OU=Departments"], want: true },
        label: "The screen lock GPO is linked to Finance",
      },
      { c: { t: "gpoLink", gpo: "PurveX - Finance Screen Lock", ous: ["OU=Operations,OU=Departments"], want: false }, label: "The screen lock GPO is no longer linked to Operations" },
    ],
    { tickets: ["INC-1054"] }
  ),
  "tq-19": G(
    [
      { c: { t: "file", path: "Shares\\Finance\\Invoice_0923.pdf.exe", want: false }, label: "The file is gone from the Finance share" },
      { c: { t: "file", path: "Quarantine\\Invoice_0923.pdf.exe", want: true }, label: "The file is kept in C:\\PurveX\\Quarantine" },
    ],
    { tickets: ["INC-1055"] }
  ),
  // Scope SMB to the training pod's local subnet so the domain controller
  // continues serving required shares to its clients. Production networks
  // must map every approved client subnet before applying a restriction.
  "zt-02": G(
    [{ c: { t: "fwRuleScope", name: "PurveX Legacy - Internal File Access", remoteAddress: "LocalSubnet4" }, label: "The SMB rule is limited to the local IPv4 subnet and remains enabled" }],
    { tickets: ["INC-1067"] }
  ),
  // The Credential Campaign: require both the effective Block rule and the
  // cleanup of the redundant training Allow entry. cp-03 only names the task.
  "cp-04": G(
    [
      { c: { t: "fwRuleBlock", name: "INC-1069 Beacon Block", remoteAddress: "203.0.113.88" }, label: "A scoped outbound block is enabled for the observed destination" },
      { c: { t: "fwRuleOff", name: "PurveX Update Helper Service" }, label: "The redundant training Allow rule is disabled" },
    ],
    { tickets: ["INC-1069"] }
  ),
  // The Open Door campaign's own Installation/C2 stage, with its own scoped
  // Block rule and redundant Allow entry. od-04 only names the task.
  "od-05": G(
    [
      { c: { t: "fwRuleBlock", name: "INC-1077 Beacon Block", remoteAddress: "203.0.113.104" }, label: "A scoped outbound block is enabled for the observed destination" },
      { c: { t: "fwRuleOff", name: "Directory Replication Sync" }, label: "The redundant training Allow rule is disabled" },
    ],
    { tickets: ["INC-1077"] }
  ),
  // The Open Door campaign's Actions on Objectives: the staged export is
  // moved to Quarantine, the same file-pair check ao-02/cry-06 already use.
  // od-06 (naming the file) has no lab-state check, same as tq-06.
  "od-07": G(
    [
      { c: { t: "file", path: "Shares\\Compliance\\ops-batch-export.csv", want: false }, label: "The staged file is gone from the Compliance share" },
      { c: { t: "file", path: "Quarantine\\ops-batch-export.csv", want: true }, label: "It is kept in C:\\PurveX\\Quarantine" },
    ],
    { tickets: ["INC-1078"] }
  ),
  // The retired service account is disabled and its obsolete SPN removed.
  "rk-03": G(
    [
      { c: { t: "enabled", sam: "svc-reports", want: false }, label: "The retired svc-reports account is disabled" },
      { c: { t: "spn", sam: "svc-reports", want: false }, label: "svc-reports has no SPN left" },
    ],
    { users: ["svc-reports"] }
  ),
  // This lesson verifies the Windows audit-policy switch. Production DCSync
  // detection also needs a matching domain-object SACL and central collection.
  "rk-05": G([{ c: { t: "audit", sub: "Directory Service Access", need: "Success" }, label: "Directory Service Access is audited for success" }]),
  // Turn On Script Logging's capstone: the registry key the lab has the
  // student set, read straight from the machine, the way every other
  // real-change check here already is -- not a typed-answer guess.
  "la2-04": G([{ c: { t: "sbl", want: true }, label: "PowerShell Script Block Logging is enabled" }]),
  // The TRACE capstone: verify the scoped Block entry exists and the seeded
  // Allow entry is disabled. The snapshot exposes destination addresses but
  // not remote ports, so the mission answer still checks the observed port.
  "tr-08": G(
    [
      { c: { t: "fwRuleBlock", name: "INC-1150 Beacon Block", remoteAddress: "203.0.113.77" }, label: "A scoped outbound block is enabled for the observed destination" },
      { c: { t: "fwRuleOff", name: "Windows Update Assistant Network" }, label: "The redundant training Allow rule is disabled" },
    ],
    { tickets: ["INC-1150"] }
  ),
  // The wire-capture capstone: the burned service account is contained by
  // disabling it, which the snapshot reports. Kept, not deleted, so the review
  // still has it.
  // The integrity capstone: the unsigned mirror is moved to Quarantine, which
  // infra.files reports by path. Same shape as tq-19.
  // Week 2: Tuesday After the Breach. Both reuse the INC-1058 files every lab plants.
  "w2-02": G(
    [
      { c: { t: "file", path: "Shares\\IT\\vpn-client-2.4.1-mirror-b.txt", want: false }, label: "The altered mirror is gone from the IT share" },
      { c: { t: "file", path: "Quarantine\\vpn-client-2.4.1-mirror-b.txt", want: true }, label: "It is kept in C:\\PurveX\\Quarantine" },
    ],
    { tickets: ["INC-1058"] }
  ),
  "w2-04": G(
    [
      // The build creates every account due a change, and INC-1091 clears it
      // for these two. The script it plants proves the plant landed.
      { c: { t: "file", path: "Shares\\IT\\settlement-upload.ps1", want: true }, label: "This morning's tickets are in this lab" },
      { c: { t: "flag", sam: "taylor.osei", flag: "passwordExpired", want: true }, label: "taylor.osei must change the password at next logon" },
      { c: { t: "flag", sam: "jordan.ellis", flag: "passwordExpired", want: true }, label: "jordan.ellis must change the password at next logon" },
    ],
    { tickets: ["INC-1058", "INC-1091"] }
  ),
  // Week 4's effective-access challenge: a Help Desk account is pulled out of
  // Compliance Users, the access-level group an audit found it never needed.
  // Same member check tq-05/cp-06 already use.
  // The sign-in log challenge's capstone: the account the real lockout event
  // pointed to is unlocked, the same flag check tq-02 already uses.
  "sl-03": G(
    [{ c: { t: "flag", sam: "petra.lindqvist", flag: "lockedOut", want: false }, label: "petra.lindqvist is not locked out" }],
    { users: ["petra.lindqvist"] }
  ),
  // The phishing chain's Installation/C2 capstone: its scoped block plus the
  // redundant seeded Allow entry being disabled.
  "pi-02": G(
    [
      { c: { t: "fwRuleBlock", name: "INC-1075 Beacon Block", remoteAddress: "203.0.113.91" }, label: "A scoped outbound block is enabled for the observed destination" },
      { c: { t: "fwRuleOff", name: "Office Telemetry Upload" }, label: "The redundant training Allow rule is disabled" },
    ],
    { tickets: ["INC-1075"] }
  ),
  // The phishing chain's Actions on Objectives capstone: the staged file is
  // moved to Quarantine, the same file-pair check cry-06 already uses.
  "ao-02": G(
    [
      { c: { t: "file", path: "Shares\\IT\\staged-export.zip", want: false }, label: "The staged file is gone from the IT share" },
      { c: { t: "file", path: "Quarantine\\staged-export.zip", want: true }, label: "It is kept in C:\\PurveX\\Quarantine" },
    ],
    { tickets: ["INC-1076"] }
  ),
  // Phase 2's kill chain weeks (2026-12-21). Weeks 1-3 read planted evidence
  // only; the rest end in a real change, the same checks the older tickets use.
  "rec-01": G([], { tickets: ["INC-1073"] }),
  "wpn-01": G([], { tickets: ["INC-1074"] }),
  "dlv-01": G([], { tickets: ["INC-1074"] }),
  "exp-08": G(
    [
      { c: { t: "enabled", sam: "svc-reports", want: false }, label: "The retired svc-reports account is disabled" },
      { c: { t: "present", sam: "svc-reports" }, label: "Its directory record is kept" },
      { c: { t: "spn", sam: "svc-reports", want: false }, label: "svc-reports has no SPN left" },
    ],
    { users: ["svc-reports"] }
  ),
  "ins-08": G(
    [
      { c: { t: "member", sam: "ezra.lund", group: "Server Admins", want: false }, label: "ezra.lund is no longer in Server Admins" },
      { c: { t: "enabled", sam: "ezra.lund", want: true }, label: "The account itself is kept and enabled" },
    ],
    { users: ["ezra.lund"] }
  ),
  "cnc-08": G(
    [
      { c: { t: "fwRuleBlock", name: "INC-1075 Beacon Block", remoteAddress: "203.0.113.91" }, label: "A scoped outbound block is enabled for the observed destination" },
      { c: { t: "fwRuleOff", name: "Office Telemetry Upload" }, label: "The attacker's Allow rule is disabled" },
    ],
    { tickets: ["INC-1075"] }
  ),
  "aoo-03": G(
    [
      { c: { t: "file", path: "Shares\\IT\\staged-export.zip", want: false }, label: "The staged file is gone from the IT share" },
      { c: { t: "file", path: "Quarantine\\staged-export.zip", want: true }, label: "It is kept in C:\\PurveX\\Quarantine" },
    ],
    { tickets: ["INC-1076"] }
  ),
  "aoo-07": G([{ c: { t: "audit", sub: "Directory Service Access", need: "Success" }, label: "Directory Service Access is audited for success" }]),
  // The client data review reads the synthetic records the lab plants on its
  // shares. Every task needs them on the share before it can be answered; the
  // last one also needs the least-privilege group the student builds.
  "cd-01": G([], { tickets: ["DATA-SAMPLE"] }),
  "cd-02": G([], { tickets: ["DATA-SAMPLE"] }),
  "cd-03": G([], { tickets: ["DATA-SAMPLE"] }),
  "cd-04": G([], { tickets: ["DATA-SAMPLE"] }),
  "cd-05": G([], { tickets: ["DATA-SAMPLE"] }),
  "cd-06": G([], { tickets: ["DATA-SAMPLE"] }),
  "cd-07": G(
    [
      { c: { t: "group", name: "Client Data Readers", category: "Security", container: "OU=AccessLevels" }, label: "Client Data Readers is a security group in AccessLevels" },
      { c: { t: "member", sam: "sam.whitfield", group: "Client Data Readers", want: true }, label: "sam.whitfield is in it" },
      { c: { t: "member", sam: "jamie.torres", group: "Client Data Readers", want: true }, label: "jamie.torres is in it" },
      { c: { t: "member", sam: "devon.brooks", group: "Client Data Readers", want: true }, label: "devon.brooks is in it" },
      { c: { t: "member", sam: "morgan.lee", group: "Client Data Readers", want: true }, label: "morgan.lee is in it" },
      // Least privilege: every other staff account stays out.
      { c: { t: "member", sam: "alex.rivera", group: "Client Data Readers", want: false }, label: "alex.rivera is not in it" },
      { c: { t: "member", sam: "priya.nair", group: "Client Data Readers", want: false }, label: "priya.nair is not in it" },
      { c: { t: "member", sam: "taylor.osei", group: "Client Data Readers", want: false }, label: "taylor.osei is not in it" },
      { c: { t: "member", sam: "riley.kwan", group: "Client Data Readers", want: false }, label: "riley.kwan is not in it" },
      { c: { t: "member", sam: "jordan.ellis", group: "Client Data Readers", want: false }, label: "jordan.ellis is not in it" },
    ],
    { tickets: ["DATA-SAMPLE"] }
  ),
  // Week 1: The Weekend Incident Report. The build plants all three incidents
  // (INC-1090). Each fix is read back from the lab.
  "w1-01": G([
    { c: { t: "file", path: "Shares\\Operations\\WM_Client_Export.csv", want: false }, label: "The client export is gone from the Operations share" },
    { c: { t: "file", path: "Shares\\WealthManagement\\WM_Client_Export.csv", want: true }, label: "The client export is in the Wealth Management share" },
  ], { tickets: ["INC-1090"] }),
  // The approved file is 299 bytes. Notepad may drop the last line break or
  // add a byte-order mark, so those sizes count too. The altered file is
  // four bytes longer and none of its variants land on these.
  "w1-02": G([{ c: { t: "fileSize", path: "Shares\\Finance\\Wire_Approvals_Nov.csv", sizes: [299, 297, 302, 300] }, label: "Wire_Approvals_Nov.csv matches the approved copy again" }], { tickets: ["INC-1090"] }),
  "w1-03": G([
    // The hash file proves the setup ran: with no rule at all, "off" would pass by itself.
    { c: { t: "file", path: "Shares\\Finance\\Wire_Approvals_Nov.sha256", want: true }, label: "The weekend's incidents are in this lab" },
    { c: { t: "fwRuleOff", name: "PurveX Maint - Block File Sharing" }, label: "The maintenance block rule is disabled or removed" },
  ], { tickets: ["INC-1090"] }),
  // Week 3: The Three-Minute Job. The build plants svc-settlements and its
  // nightly cron job on web01 for every hosted pod (INC-1057). Disabling the
  // account is the one real, lab-verified change; everything else the
  // challenge asks for happens on web01, which the snapshot cannot see.
  "w3-04": G([{ c: { t: "enabled", sam: "svc-settlements", want: false }, label: "svc-settlements is disabled" }], { tickets: ["INC-1057"] }),
  // Week 4: The Quarterly Access Review. frontdesk.shared and priya.nair's
  // Domain Admins membership come from the build (INC-1093). noor.ahmadi is the
  // INC-1071 account every lab already plants.
  "w4-01": G([{ c: { t: "enabled", sam: "frontdesk.shared", want: false }, label: "frontdesk.shared is disabled" }], { tickets: ["INC-1093"] }),
  "w4-03": G(
    [{ c: { t: "member", sam: "noor.ahmadi", group: "Compliance Users", want: false }, label: "noor.ahmadi is not in Compliance Users" }],
    { users: ["noor.ahmadi"], tickets: ["INC-1093"] }
  ),
  "w4-04": G([
    { c: { t: "present", sam: "frontdesk.shared" }, label: "The access review is in this lab" },
    { c: { t: "member", sam: "priya.nair", group: "Domain Admins", want: false }, label: "priya.nair is not in Domain Admins" },
  ], { tickets: ["INC-1093"] }),
  // Weeks 1, 2 and 4 expanded to ten findings each. See Build-Environment.ps1's
  // Ensure-PhaseOneChallengeTickets for INC-1081 through INC-1088.
  "w1-06": G([{ c: { t: "enabled", sam: "dana.ruiz", want: false }, label: "dana.ruiz is disabled" }], { users: ["dana.ruiz"], tickets: ["INC-1081"] }),
  "w1-07": G([{ c: { t: "enabled", sam: "casey.fallon", want: true }, label: "casey.fallon is enabled" }], { users: ["casey.fallon"], tickets: ["INC-1082"] }),
  "w1-09": G([{ c: { t: "noexpire", sam: "svc-weekend-report", want: false }, label: "svc-weekend-report's password can expire again" }], { users: ["svc-weekend-report"], tickets: ["INC-1083"] }),
  "w2-07": G([{ c: { t: "enabled", sam: "svc-trainingvendor", want: false }, label: "svc-trainingvendor is disabled" }], { users: ["svc-trainingvendor"], tickets: ["INC-1084"] }),
  "w2-08": G([{ c: { t: "noexpire", sam: "harper.voss", want: false }, label: "harper.voss's password can expire again" }], { users: ["harper.voss"], tickets: ["INC-1085"] }),
  "w4-07": G([{ c: { t: "desc", sam: "svc-reporting", text: "02:00-04:00" }, label: "svc-reporting's Description records its approved run window" }], { users: ["svc-reporting"], tickets: ["INC-1086"] }),
  "w4-08": G([{ c: { t: "computer", name: "OPS-WKS11", enabled: false }, label: "OPS-WKS11 is disabled" }], { computers: ["OPS-WKS11"], tickets: ["INC-1087"] }),
  "w4-09": G([{ c: { t: "noexpire", sam: "sana.iqbal", want: false }, label: "sana.iqbal's password can expire again" }], { users: ["sana.iqbal"], tickets: ["INC-1088"] }),
  // Home Lab: A New Hire's First Week. The build plants maya.okafor (INC-1094)
  // in the wrong department on purpose, with a password that is not due a
  // change, so none of these checks pass before the work.
  "dk-02": G([{ c: { t: "flag", sam: "maya.okafor", flag: "passwordExpired", want: true }, label: "maya.okafor must change the password at next logon" }], { tickets: ["INC-1094"] }),
  "dk-07": G([{ c: { t: "flag", sam: "maya.okafor", flag: "passwordExpired", want: true }, label: "maya.okafor still has to change the password at next logon" }], { tickets: ["INC-1094"] }),
  "dk-04": G(
    [{ c: { t: "container", sam: "maya.okafor", ou: "OU=Users,OU=WealthManagement,OU=Departments" }, label: "maya.okafor is in the Wealth Management Users folder" }], { tickets: ["INC-1094"] }),
  "dk-05": G(
    [
      { c: { t: "member", sam: "maya.okafor", group: "Wealth Management Users", want: true }, label: "maya.okafor is in Wealth Management Users" },
      { c: { t: "member", sam: "maya.okafor", group: "Operations Users", want: false }, label: "maya.okafor is no longer in Operations Users" },
    ], { tickets: ["INC-1094"] }),
  "dk-06": G([{ c: { t: "desc", sam: "maya.okafor", text: "DESK-2001" }, label: "maya.okafor's Description records ticket DESK-2001" }], { tickets: ["INC-1094"] }),
  "dk-10": G(
    [
      { c: { t: "container", sam: "maya.okafor", ou: "OU=Users,OU=WealthManagement,OU=Departments" }, label: "maya.okafor lives in the Wealth Management Users folder" },
      { c: { t: "member", sam: "maya.okafor", group: "Wealth Management Users", want: true }, label: "maya.okafor is in Wealth Management Users" },
      { c: { t: "member", sam: "maya.okafor", group: "Operations Users", want: false }, label: "maya.okafor is out of Operations Users" },
      { c: { t: "enabled", sam: "maya.okafor", want: true }, label: "maya.okafor is enabled" },
    ], { tickets: ["INC-1094"] }),
  // Home Lab Week Two: Theo Marsh, transferring from Operations into IT, with
  // the same wrong-OU mistake as Maya plus two new ones: left in Operations
  // Users instead of IT Users, and imported with Password Not Required set.
  "dk-11": G(
    [{ c: { t: "container", sam: "theo.marsh", ou: "OU=Users,OU=IT,OU=Departments" }, label: "theo.marsh is in the IT Users folder" }],
    { users: ["theo.marsh"], tickets: ["INC-1095"] }
  ),
  "dk-12": G(
    [
      { c: { t: "member", sam: "theo.marsh", group: "IT Users", want: true }, label: "theo.marsh is in IT Users" },
      { c: { t: "member", sam: "theo.marsh", group: "Operations Users", want: false }, label: "theo.marsh is no longer in Operations Users" },
      { c: { t: "member", sam: "theo.marsh", group: "IT Admins", want: false }, label: "theo.marsh was not also added to IT Admins" },
    ],
    { users: ["theo.marsh"], tickets: ["INC-1095"] }
  ),
  "dk-13": G(
    [{ c: { t: "flag", sam: "theo.marsh", flag: "pwdNotRequired", want: false }, label: "theo.marsh no longer has Password not required set" }],
    { users: ["theo.marsh"], tickets: ["INC-1095"] }
  ),
  "dk-14": G(
    [
      { c: { t: "container", sam: "theo.marsh", ou: "OU=Users,OU=IT,OU=Departments" }, label: "theo.marsh is in the IT Users folder" },
      { c: { t: "member", sam: "theo.marsh", group: "IT Users", want: true }, label: "theo.marsh is in IT Users" },
      { c: { t: "member", sam: "theo.marsh", group: "Operations Users", want: false }, label: "theo.marsh is out of Operations Users" },
      { c: { t: "flag", sam: "theo.marsh", flag: "pwdNotRequired", want: false }, label: "theo.marsh no longer has Password not required set" },
    ],
    { users: ["theo.marsh"], tickets: ["INC-1095"] }
  ),
  "dk-15": G(
    [{ c: { t: "flag", sam: "theo.marsh", flag: "passwordExpired", want: true }, label: "theo.marsh must change the password at next logon" }],
    { users: ["theo.marsh"], tickets: ["INC-1095"] }
  ),
  "dk-19": G(
    [
      { c: { t: "container", sam: "maya.okafor", ou: "OU=Users,OU=WealthManagement,OU=Departments" }, label: "maya.okafor still lives in the Wealth Management Users folder" },
      { c: { t: "member", sam: "maya.okafor", group: "Wealth Management Users", want: true }, label: "maya.okafor is still in Wealth Management Users" },
      { c: { t: "member", sam: "maya.okafor", group: "Operations Users", want: false }, label: "maya.okafor is still out of Operations Users" },
      { c: { t: "enabled", sam: "maya.okafor", want: true }, label: "maya.okafor is still enabled" },
    ],
    { tickets: ["INC-1094"] }
  ),
  "dk-20": G(
    [
      { c: { t: "container", sam: "theo.marsh", ou: "OU=Users,OU=IT,OU=Departments" }, label: "theo.marsh lives in the IT Users folder" },
      { c: { t: "member", sam: "theo.marsh", group: "IT Users", want: true }, label: "theo.marsh is in IT Users" },
      { c: { t: "member", sam: "theo.marsh", group: "Operations Users", want: false }, label: "theo.marsh is out of Operations Users" },
      { c: { t: "flag", sam: "theo.marsh", flag: "pwdNotRequired", want: false }, label: "theo.marsh no longer has Password not required set" },
      { c: { t: "flag", sam: "theo.marsh", flag: "passwordExpired", want: true }, label: "theo.marsh must change the password at next logon" },
    ],
    { users: ["theo.marsh"], tickets: ["INC-1095"] }
  ),
} as const;

type Gate = { checks: { c: Check; label: string }[]; needs?: Needs };

export function missionGate(id: string) {
  return (MISSION_LAB as Record<string, Gate>)[id] ?? null;
}

/** True when the snapshot holds every object this ticket was planted with. */
export function hasMissionObjects(id: string, s: LabSnapshot) {
  const needs = missionGate(id)?.needs;
  if (!needs) return true;
  const has = (list: string[] | undefined, names: string[]) => (list ?? []).every((n) => names.includes(n.toLowerCase()));
  return (
    has(needs.users, s.users.map((u) => u.sam.toLowerCase())) &&
    has(needs.groups, s.groups.map((g) => g.name.toLowerCase())) &&
    has(needs.ous, s.ous.map((o) => o.path.toLowerCase())) &&
    has(needs.computers, s.computers.map((c) => c.name.toLowerCase())) &&
    has(needs.tickets, (s.infra?.planted ?? []).map((t) => t.toLowerCase())) &&
    (needs.ouNotes ?? []).every((n) => s.ous.some((o) => o.path.toLowerCase() === n.ou.toLowerCase() && (o.description ?? "").includes(n.text)))
  );
}

/**
 * Every ticket the build script marks as planted in C:\PurveX\tickets.txt.
 * A hosted lab missing any of them was built before that ticket shipped, and
 * gets a repair. check:range:challenges fails if this list and
 * Build-Environment.ps1 disagree. INC-1057 is planted on hosted labs only.
 */
export const PLANTED_TICKETS = [
  "DATA-SAMPLE",
  "INC-1041",
  "INC-1052",
  "INC-1053",
  "INC-1054",
  "INC-1055",
  "INC-1056",
  "INC-1057",
  "INC-1058",
  "INC-1061",
  "INC-1064",
  "INC-1067",
  "INC-1069",
  "INC-1072",
  "INC-1073",
  "INC-1074",
  "INC-1075",
  "INC-1076",
  "INC-1077",
  "INC-1078",
  "INC-1079",
  "INC-1080",
  "INC-1090",
  "INC-1091",
  "INC-1092",
  "INC-1093",
  "INC-1094",
  "INC-1081",
  "INC-1082",
  "INC-1083",
  "INC-1084",
  "INC-1085",
  "INC-1086",
  "INC-1087",
  "INC-1088",
  "INC-1089",
  "INC-1095",
  // The failed sign-ins themselves, planted after their tickets: a lab built
  // before they existed has the ticket but no 4625 events to count.
  "INC-1072-4625",
  "INC-1073-4625",
  "INC-1093-4625",
] as const;

/** Which of these tickets the lab has not planted yet. */
export function missingTickets(s: LabSnapshot, tickets: readonly string[] = PLANTED_TICKETS): string[] {
  const have = new Set((s.infra?.planted ?? []).map((t) => t.toUpperCase()));
  return tickets.filter((t) => !have.has(t.toUpperCase()));
}

/** True when the lab was built with the Ticket Queue objects. Without them there is nothing to check. */
export function hasTicketObjects(s: LabSnapshot) {
  const users = new Set(s.users.map((u) => u.sam.toLowerCase()));
  return (
    s.groups.some((g) => g.name.toLowerCase() === "all employees") ||
    users.has("old.intern") ||
    users.has("svc-backup-job") ||
    s.computers.some((c) => ["wm-wks07", "ops-wks03"].includes(c.name.toLowerCase()))
  );
}

/** What a check is about, so a lab finding and a ticket that fix the same thing compare equal. */
function checkKey(c: Check): string {
  const r = c as Record<string, unknown>;
  if (c.t === "policy") return `policy:${String(r.key).startsWith("lockout") ? "lockout" : String(r.key)}`;
  if (c.t === "member") return `member:${String(r.sam).toLowerCase()}:${String(r.group).toLowerCase()}`;
  const subject = r.sam ?? r.name ?? r.sub ?? r.path ?? "";
  return `${c.t}:${String(subject).toLowerCase()}`;
}

// Every challenge ticket, not only the Ticket Queue's: a challenge plants its
// problem in the lab (maya.okafor in the wrong department for A New Hire's
// First Week), and a daily case built from that problem would hand the
// student the challenge's own fix.
const TICKET_KEYS: [string, Set<string>][] = Object.entries(MISSION_LAB as Record<string, Gate>).map(([id, g]) => [
  id,
  new Set(g.checks.map(({ c }) => checkKey(c))),
]);

/** Every account a challenge ticket checks, lowercased. A daily lab task leaves these alone. */
export const CHALLENGE_ACCOUNTS: ReadonlySet<string> = new Set(
  Object.values(MISSION_LAB as Record<string, Gate>).flatMap((g) =>
    g.checks.map(({ c }) => (c as Record<string, unknown>).sam).filter((v): v is string => typeof v === "string").map((v) => v.toLowerCase())
  )
);

/** The ticket whose fix is this change, if any. A finding it covers is that ticket's work, not a separate job. */
export function ticketFor(checks: Check[]): string | null {
  const keys = checks.filter((c) => !(c.t === "enabled" && c.want)).map(checkKey);
  return TICKET_KEYS.find(([, set]) => keys.some((k) => set.has(k)))?.[0] ?? null;
}

export function checkMission(id: string, snapshot: LabSnapshot) {
  const gate = missionGate(id);
  if (!gate) return null;
  const results = gate.checks.map(({ c, label }) => ({ label, ok: evalCheck(snapshot, c) }));
  return { results, passed: results.every((r) => r.ok) };
}
