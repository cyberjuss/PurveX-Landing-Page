import type { Results, Skill } from "@/lib/academy-score";
import { PROOF_TICKETS } from "@/lib/academy-proof";

export type MissionCatalogEntry = {
  id: string;
  challenge:
    | "day-one"
    | "ticket-queue"
    | "client-data"
    | "new-hire-week"
    | "weekend-incident-report"
    | "tuesday-after-breach"
    | "network-change"
    | "access-review"
    | "first-alert"
    | "domain-recon"
    | "know-the-payload"
    | "the-disguised-attachment"
    | "the-guess-that-landed"
    | "two-ways-to-stay"
    | "the-logging-that-went-dark"
    | "what-they-came-for";
  title: string;
  prompt: string;
  skill: Skill;
};

// Questions and titles only — never flags or explanations. The coach uses
// this to know what a mission asked, not how to solve it.
export const MISSION_CATALOG: Record<string, MissionCatalogEntry> = {
  "d1-01": {
    id: "d1-01",
    challenge: "day-one",
    title: "Which Group Is Jordan In?",
    prompt: "Which department group is jordan.ellis in?",
    skill: "accounts",
  },
  "d1-02": {
    id: "d1-02",
    challenge: "day-one",
    title: "Who Is an Admin?",
    prompt: "Find who has admin rights in the directory.",
    skill: "accounts",
  },
  "d1-03": {
    id: "d1-03",
    challenge: "day-one",
    title: "Where Are the Access Groups?",
    prompt: "Find where the access groups live in the directory.",
    skill: "directory",
  },
  "d1-04": {
    id: "d1-04",
    challenge: "day-one",
    title: "The Folder That Is Not an OU",
    prompt: "Spot the default folder that is not an OU.",
    skill: "directory",
  },
  "d1-05": {
    id: "d1-05",
    challenge: "day-one",
    title: "What Is the Admin Group For?",
    prompt: "Read a description on an admin group.",
    skill: "accounts",
  },
  "d1-06": {
    id: "d1-06",
    challenge: "day-one",
    title: "Is Priya on the Help Desk Group?",
    prompt: "Decide whether a job title means group membership.",
    skill: "accounts",
  },
  "d1-07": {
    id: "d1-07",
    challenge: "day-one",
    title: "Who Is the Settlements Coordinator?",
    prompt: "Find an account by title.",
    skill: "accounts",
  },
  "d1-08": {
    id: "d1-08",
    challenge: "day-one",
    title: "What Is the Workstation Called?",
    prompt: "Find a computer object in the directory.",
    skill: "directory",
  },
  "d1-09": {
    id: "d1-09",
    challenge: "day-one",
    title: "How Many People Are in Compliance?",
    prompt: "Count members of a group.",
    skill: "accounts",
  },
  "d1-10": {
    id: "d1-10",
    challenge: "day-one",
    title: "How Many Departments Are There?",
    prompt: "Count departments in the lab.",
    skill: "directory",
  },
  "tq-01": {
    id: "tq-01",
    challenge: "ticket-queue",
    title: "Missing Announcements (INC-1041)",
    prompt: "Jamie Torres is not getting company-wide email. Find the firm-wide announcement group, add her if she is missing, then report how many members it has.",
    skill: "accounts",
  },
  "tq-02": {
    id: "tq-02",
    challenge: "ticket-queue",
    title: "Locked Out (INC-1042)",
    prompt: "Riley Kwan cannot sign in and thinks she is locked out. Open the account before you act. Restore sign-in if needed, then report what was actually wrong, locked or disabled.",
    skill: "troubleshooting",
  },
  "tq-03": {
    id: "tq-03",
    challenge: "ticket-queue",
    title: "New Hire Access (INC-1043)",
    prompt: "Create Casey Reed with IT Users only and clean out anyone who is not a current IT person. Read the leftover intern Description before you disable it and report the ticket number written there.",
    skill: "accounts",
  },
  "tq-04": {
    id: "tq-04",
    challenge: "ticket-queue",
    title: "The Backup Account (INC-1044)",
    prompt: "Auditors need a written run window on svc-backup-job. Find the approved hours on the folder that holds the account, write them on Description, then report the window you wrote.",
    skill: "troubleshooting",
  },
  "tq-05": {
    id: "tq-05",
    challenge: "ticket-queue",
    title: "The Transfer That Did Not Happen (INC-1045)",
    prompt: "Devon Brooks in Compliance needs Taylor Osei's transfer finished. Move the account and switch the groups, then report the title still on the account.",
    skill: "troubleshooting",
  },
  "tq-11": {
    id: "tq-11",
    challenge: "ticket-queue",
    title: "Contractor Offboarding (INC-1047)",
    prompt: "A contractor's engagement has ended. Disable kai.mendes and remove the account's access while keeping it for records, then report the sponsor named on the account.",
    skill: "accounts",
  },
  "tq-12": {
    id: "tq-12",
    challenge: "ticket-queue",
    title: "Admin Rights Request (INC-1048)",
    prompt: "Sam Whitfield asks to be added to Server Admins to install software. Read the group's Description before deciding, then report the access level it grants.",
    skill: "security",
  },
  "tq-13": {
    id: "tq-13",
    challenge: "ticket-queue",
    title: "Audit Finding (INC-1049)",
    prompt: "An auditor found a staff account whose password never expires. Find it among the accounts with that setting, clear it, and report the username.",
    skill: "security",
  },
  "tq-14": {
    id: "tq-14",
    challenge: "ticket-queue",
    title: "New Laptop Missing Policies (INC-1050)",
    prompt: "Jordan's new laptop FIN-LT14 is not getting Finance policies. Find where it landed, move it to the Finance workstations OU, and report the folder it was sitting in.",
    skill: "directory",
  },
  "tq-15": {
    id: "tq-15",
    challenge: "ticket-queue",
    title: "Group Cannot Open the Share (INC-1051)",
    prompt: "Members of Finance Reports cannot open the reports share. Find why the group grants nothing, fix it, and report how many members it has.",
    skill: "accounts",
  },
  "tq-16": {
    id: "tq-16",
    challenge: "ticket-queue",
    title: "Share Will Not Open by Name (INC-1052)",
    prompt: "Staff can reach the file share by IP address but not by the name files. Find what the name resolves to, point it back at the domain controller, and report the wrong address.",
    skill: "troubleshooting",
  },
  // The hardening tickets. Unlike the others nothing is planted for these:
  // the domain ships this way, which is the point. A real estate is not
  // broken, it is unfinished, and the work is noticing that and closing it.
  "tq-21": {
    id: "tq-21",
    challenge: "ticket-queue",
    title: "Nothing Stops Password Guessing (INC-1059)",
    prompt: "Security found the domain never locks an account, however many times a password is wrong. Set a lockout policy of 10 tries or fewer with a lock of at least 15 minutes, then report the event ID a domain controller writes when an account is locked out.",
    skill: "security",
  },
  "tq-22": {
    id: "tq-22",
    challenge: "ticket-queue",
    title: "No Record of What Ran (INC-1060)",
    prompt: "An investigation stalled because nothing on the domain controller records which programs were started. Turn on auditing for process creation, then report the event ID that records a new process.",
    skill: "security",
  },
  "tq-23": {
    id: "tq-23",
    challenge: "ticket-queue",
    title: "The Security Log Runs Out (INC-1061)",
    prompt: "The Security log is overwriting itself within days, so last week's sign-ins are already gone. Raise its maximum size to at least 512 MB, then report the size in MB it was set to before you changed it.",
    skill: "security",
  },
  "tq-24": {
    id: "tq-24",
    challenge: "ticket-queue",
    title: "Admins Under the Same Rules as Everyone (INC-1062)",
    prompt: "Accounts that can change the domain are held to the same password rules as everyone else. Apply a fine-grained password policy of at least 16 characters, locking after 5 tries or fewer, to the IT administrators group. Then report the group you applied it to.",
    skill: "security",
  },
  "tq-25": {
    id: "tq-25",
    challenge: "ticket-queue",
    title: "A Workstation Nobody Uses (INC-1063)",
    prompt: "Operations says a workstation in their folder was decommissioned and never retired in the directory. Find it, read its Description, disable it without deleting it, and report the ticket number written there.",
    skill: "directory",
  },
  "tq-20": {
    id: "tq-20",
    challenge: "ticket-queue",
    title: "Payroll Works for Some People (INC-1056)",
    prompt: "The payroll portal times out for some people and works for others. Find why the name resolves differently between attempts, remove the stale record, and report its address.",
    skill: "troubleshooting",
  },
  "tq-17": {
    id: "tq-17",
    challenge: "ticket-queue",
    title: "Vendor Remote Access Left Open (INC-1053)",
    prompt: "A firewall rule opened for a vendor visit is still allowing remote access to the domain controller. Find it, disable it, and report the port it allowed.",
    skill: "security",
  },
  "tq-18": {
    id: "tq-18",
    challenge: "ticket-queue",
    title: "Screens That Never Lock (INC-1054)",
    prompt: "Finance screens never lock while Operations screens lock early. Find the screen lock GPO, link it to Finance, remove the wrong link, and report the OU it was linked to.",
    skill: "directory",
  },
  "tq-19": {
    id: "tq-19",
    challenge: "ticket-queue",
    title: "The Invoice Nobody Saved (INC-1055)",
    prompt: "An unknown invoice file appeared on the Finance share. Find it, move it to quarantine without opening it, and report its full name with every extension.",
    skill: "security",
  },
  "cd-01": { id: "cd-01", challenge: "client-data", title: "Where the Numbers Live", prompt: "Find the file on the shares that holds client Social Security numbers.", skill: "security" },
  "cd-02": { id: "cd-02", challenge: "client-data", title: "Counting the Book", prompt: "Count the clients in the client register.", skill: "security" },
  "cd-03": { id: "cd-03", challenge: "client-data", title: "Waiting on Paperwork", prompt: "Count the KYC reviews still awaiting documents.", skill: "security" },
  "cd-04": { id: "cd-04", challenge: "client-data", title: "One Signature on Every Payment", prompt: "Find who approved the vendor payments.", skill: "security" },
  "cd-05": { id: "cd-05", challenge: "client-data", title: "The Batch That Did Not Balance", prompt: "Find the settlement batch that did not reconcile.", skill: "security" },
  "cd-06": { id: "cd-06", challenge: "client-data", title: "Fingerprint the Register", prompt: "Take the SHA-256 hash of the client register.", skill: "security" },
  "cd-07": { id: "cd-07", challenge: "client-data", title: "Who Can Read the Register", prompt: "Build a least-privilege reader group and name the group the share lets read it today.", skill: "accounts" },
  "dk-01": {
    id: "dk-01",
    challenge: "new-hire-week",
    title: "Find the Caller",
    prompt: "Use Find to open jordan.ellis and report the title on the account.",
    skill: "directory",
  },
  "dk-02": {
    id: "dk-02",
    challenge: "new-hire-week",
    title: "Reset and Force a Change",
    prompt: "Reset maya.okafor's password with a change at next logon and say which fix the call needed.",
    skill: "troubleshooting",
  },
  "dk-03": {
    id: "dk-03",
    challenge: "new-hire-week",
    title: "Locked, Not Forgotten",
    prompt: "Choose the fix for a user who remembers the password but is locked out.",
    skill: "troubleshooting",
  },
  "dk-04": {
    id: "dk-04",
    challenge: "new-hire-week",
    title: "Put Maya in the Right Folder",
    prompt: "Move maya.okafor into Wealth Management Users and name the group that must come off.",
    skill: "accounts",
  },
  "dk-05": {
    id: "dk-05",
    challenge: "new-hire-week",
    title: "Finish the Access Half",
    prompt: "Swap maya.okafor's department group and report the one you removed.",
    skill: "accounts",
  },
  "dk-06": {
    id: "dk-06",
    challenge: "new-hire-week",
    title: "Record the Ticket",
    prompt: "Record the ticket on maya.okafor's Description and name the tab that holds Title.",
    skill: "directory",
  },
  "dk-07": {
    id: "dk-07",
    challenge: "new-hire-week",
    title: "Read the Raw Attribute",
    prompt: "Report what pwdLastSet shows on maya.okafor after the forced change.",
    skill: "troubleshooting",
  },
  "dk-08": {
    id: "dk-08",
    challenge: "new-hire-week",
    title: "The Missing Tab",
    prompt: "Name the tab missing when a computer is opened from Find.",
    skill: "directory",
  },
  "dk-09": {
    id: "dk-09",
    challenge: "new-hire-week",
    title: "Which Last Logon to Trust",
    prompt: "Choose the logon attribute that is shared between domain controllers.",
    skill: "troubleshooting",
  },
  "dk-10": {
    id: "dk-10",
    challenge: "new-hire-week",
    title: "Close the Transfer",
    prompt: "Confirm maya.okafor's transfer and name the two things that must both match.",
    skill: "accounts",
  },
  "dk-11": {
    id: "dk-11",
    challenge: "new-hire-week",
    title: "The Same Mistake Twice",
    prompt: "Move theo.marsh into IT Users and report the department OU it was sitting in before.",
    skill: "accounts",
  },
  "dk-12": {
    id: "dk-12",
    challenge: "new-hire-week",
    title: "Right Group, Not Too Much Group",
    prompt: "Swap theo.marsh's department group and name the admin group you correctly left out.",
    skill: "accounts",
  },
  "dk-13": {
    id: "dk-13",
    challenge: "new-hire-week",
    title: "The Flag Nobody Flagged",
    prompt: "Clear theo.marsh's Password not required flag, then verify the account's password state.",
    skill: "troubleshooting",
  },
  "dk-14": {
    id: "dk-14",
    challenge: "new-hire-week",
    title: "Three Checks Before Go-Live",
    prompt: "Confirm theo.marsh's OU, groups and password flag, then name the most dangerous one to miss.",
    skill: "accounts",
  },
  "dk-15": {
    id: "dk-15",
    challenge: "new-hire-week",
    title: "Force It Without Touching It",
    prompt: "Force theo.marsh to change the password at next logon without resetting it.",
    skill: "troubleshooting",
  },
  "dk-16": {
    id: "dk-16",
    challenge: "new-hire-week",
    title: "Just In Case",
    prompt: "Decide whether to leave a departing group membership in place just in case a transfer falls through.",
    skill: "troubleshooting",
  },
  "dk-17": {
    id: "dk-17",
    challenge: "new-hire-week",
    title: "Does One Group Imply the Other",
    prompt: "Check whether IT Users membership carries IT Admins rights along with it.",
    skill: "directory",
  },
  "dk-18": {
    id: "dk-18",
    challenge: "new-hire-week",
    title: "Just For Today",
    prompt: "Decide how to respond to a request for admin rights with no ticket.",
    skill: "troubleshooting",
  },
  "dk-19": {
    id: "dk-19",
    challenge: "new-hire-week",
    title: "The Audit Comes Back to Maya",
    prompt: "Confirm maya.okafor's OU, groups and enabled state are all still correct a month later.",
    skill: "accounts",
  },
  "dk-20": {
    id: "dk-20",
    challenge: "new-hire-week",
    title: "Close the Second Transfer",
    prompt: "Confirm theo.marsh's OU, groups and security flags, then name what this transfer needed that Maya's didn't.",
    skill: "accounts",
  },
  "w1-01": {
    id: "w1-01",
    challenge: "weekend-incident-report",
    title: "Close the Exposed Client Export",
    prompt: "Find the Wealth Management client export sitting in the Operations share, move it where it belongs, and report how many client records were exposed.",
    skill: "security",
  },
  "w1-02": {
    id: "w1-02",
    challenge: "weekend-incident-report",
    title: "Catch the Altered Wire",
    prompt: "Prove the November wire approvals were changed, restore the approved copy, and name the wire that was altered.",
    skill: "security",
  },
  "w1-03": {
    id: "w1-03",
    challenge: "weekend-incident-report",
    title: "Bring the File Shares Back",
    prompt: "Find what is blocking every department's file shares since the weekend, switch it off, and report the port it blocked.",
    skill: "troubleshooting",
  },
  "w1-04": {
    id: "w1-04",
    challenge: "weekend-incident-report",
    title: "Weakness or Threat?",
    prompt: "For the exposed client export, choose which part is the vulnerability and which is the threat.",
    skill: "risk",
  },
  "w1-05": {
    id: "w1-05",
    challenge: "weekend-incident-report",
    title: "Rank the Weekend",
    prompt: "Rank the three findings by risk and choose which one the firm must deal with first.",
    skill: "risk",
  },
  "w1-06": {
    id: "w1-06",
    challenge: "weekend-incident-report",
    title: "The Contractor Who Should Already Be Gone",
    prompt: "Disable a contractor's account left enabled after their engagement ended, and name its department.",
    skill: "accounts",
  },
  "w1-07": {
    id: "w1-07",
    challenge: "weekend-incident-report",
    title: "Not Actually Locked Out",
    prompt: "Check an account's real state before acting, then re-enable it after a mistaken disable.",
    skill: "accounts",
  },
  "w1-08": {
    id: "w1-08",
    challenge: "weekend-incident-report",
    title: "How Slow Is Too Slow?",
    prompt: "Decide which part of the CIA triad a day of degraded portal performance stresses.",
    skill: "risk",
  },
  "w1-09": {
    id: "w1-09",
    challenge: "weekend-incident-report",
    title: "The Weekend Report's Forgotten Password",
    prompt: "Remove a service account's password-never-expires exemption and name the setting.",
    skill: "security",
  },
  "w1-10": {
    id: "w1-10",
    challenge: "weekend-incident-report",
    title: "Pick the Pattern, Not the Mistake",
    prompt: "Choose which of the weekend's findings points to a missing process rather than a one-off mistake.",
    skill: "risk",
  },
  "w2-01": {
    id: "w2-01",
    challenge: "tuesday-after-breach",
    title: "Decode the Settlement Script",
    prompt: "Decode, in CyberChef, the password the Operations settlement script calls encrypted.",
    skill: "security",
  },
  "w2-02": {
    id: "w2-02",
    challenge: "tuesday-after-breach",
    title: "Catch the Altered Download",
    prompt: "Find which VPN client mirror fails the published SHA-256 and move it to quarantine.",
    skill: "security",
  },
  "w2-03": {
    id: "w2-03",
    challenge: "tuesday-after-breach",
    title: "The Recovery Key Call",
    prompt: "Decide what to do before reading a BitLocker recovery key to a caller.",
    skill: "security",
  },
  "w2-04": {
    id: "w2-04",
    challenge: "tuesday-after-breach",
    title: "Crack the Shared Hash",
    prompt: "Crack the password two staff share in the leaked table and force both to change it at next logon.",
    skill: "accounts",
  },
  "w2-05": {
    id: "w2-05",
    challenge: "tuesday-after-breach",
    title: "Fix the Script for Good",
    prompt: "Choose the real fix for a password stored in a script.",
    skill: "security",
  },
  "w2-06": {
    id: "w2-06",
    challenge: "tuesday-after-breach",
    title: "Is This Really Encrypted?",
    prompt: "Decode a second script's Base64-only secret and report what it actually is.",
    skill: "security",
  },
  "w2-07": {
    id: "w2-07",
    challenge: "tuesday-after-breach",
    title: "Cut the Vendor Loose",
    prompt: "Disable the breached vendor's integration account and name what its Description says it connects.",
    skill: "accounts",
  },
  "w2-08": {
    id: "w2-08",
    challenge: "tuesday-after-breach",
    title: "A Second Name in the Table",
    prompt: "Remove a second breach-exposed account's password-never-expires exemption and name its department.",
    skill: "security",
  },
  "w2-09": {
    id: "w2-09",
    challenge: "tuesday-after-breach",
    title: "Verify the Verification Email",
    prompt: "Decide how to handle a breach-notice-styled email that asks you to click a sign-in link.",
    skill: "risk",
  },
  "w2-10": {
    id: "w2-10",
    challenge: "tuesday-after-breach",
    title: "What Goes in the Timeline",
    prompt: "Choose what belongs in an incident report's timeline as evidence.",
    skill: "logs",
  },
  "w3-01": {
    id: "w3-01",
    challenge: "network-change",
    title: "What's Calling Out Every Three Minutes",
    prompt: "Find the cron job on web01 behind a recurring connection to the domain controller, and report the script it runs.",
    skill: "troubleshooting",
  },
  "w3-02": {
    id: "w3-02",
    challenge: "network-change",
    title: "Scan the Door It Knocks On",
    prompt: "Scan the domain controller from web01 with Nmap and report which directory port, plain or encrypted, is actually open.",
    skill: "security",
  },
  "w3-03": {
    id: "w3-03",
    challenge: "network-change",
    title: "Capture the Bind",
    prompt: "Capture the job's LDAP simple bind and read the password it signs in with.",
    skill: "security",
  },
  "w3-04": {
    id: "w3-04",
    challenge: "network-change",
    title: "Take the Account Out of Service",
    prompt: "Disable the exposed service account and the job behind it, and report the file it pulled off the share unencrypted.",
    skill: "security",
  },
  "w3-05": {
    id: "w3-05",
    challenge: "network-change",
    title: "Name the Fix",
    prompt: "Name the encrypted protocol that should have carried the bind instead of plain LDAP.",
    skill: "security",
  },
  "w3-06": {
    id: "w3-06",
    challenge: "network-change",
    title: "Spot the Beacon",
    prompt: "Watch web01's traffic in Wireshark and name the protocol of the repeating connection it makes to the domain controller.",
    skill: "troubleshooting",
  },
  "w3-07": {
    id: "w3-07",
    challenge: "network-change",
    title: "Follow the Whole Conversation",
    prompt: "Follow the TCP stream of the LDAP bind in Wireshark and read the account it signs in as.",
    skill: "security",
  },
  "w3-08": {
    id: "w3-08",
    challenge: "network-change",
    title: "Cut the Beacon Off at the Network",
    prompt: "Block web01 from reaching the domain controller on plain LDAP and confirm in Wireshark the bind no longer crosses the wire.",
    skill: "security",
  },
  "w3-09": {
    id: "w3-09",
    challenge: "network-change",
    title: "Confirm the Access Is Really Gone",
    prompt: "Try to trigger the removed job the same way as before and report what sudo prints now.",
    skill: "troubleshooting",
  },
  "w3-10": {
    id: "w3-10",
    challenge: "network-change",
    title: "Name the Real Root Cause",
    prompt: "Choose whether the incident's root cause was the bind, the file pull, or both together.",
    skill: "risk",
  },
  "w4-06": {
    id: "w4-06",
    challenge: "access-review",
    title: "Has Someone Been Guessing?",
    prompt: "Count the failed sign-ins for the shared reception login in the Security log with Event Viewer.",
    skill: "logs",
  },
  "w4-01": {
    id: "w4-01",
    challenge: "access-review",
    title: "Retire the Shared Login",
    prompt: "Find the account several people sign in with, disable it, and report its username.",
    skill: "access",
  },
  "w4-02": {
    id: "w4-02",
    challenge: "access-review",
    title: "The MFA Exemption Request",
    prompt: "Decide how to answer an executive who wants to skip MFA.",
    skill: "access",
  },
  "w4-03": {
    id: "w4-03",
    challenge: "access-review",
    title: "Access That Outlived the Audit",
    prompt: "Remove the Compliance access a help desk technician kept after an audit and name the group.",
    skill: "access",
  },
  "w4-04": {
    id: "w4-04",
    challenge: "access-review",
    title: "The Temporary Domain Admin",
    prompt: "Find the staff account left in Domain Admins after the migration and remove it.",
    skill: "access",
  },
  "w4-05": {
    id: "w4-05",
    challenge: "access-review",
    title: "Change One Number in the URL",
    prompt: "Name the failure and the fix when changing a client number shows another client's statement.",
    skill: "access",
  },
  "w4-07": {
    id: "w4-07",
    challenge: "access-review",
    title: "The Service Account With No Record",
    prompt: "Record svc-reporting's approved run window in its Description field.",
    skill: "access",
  },
  "w4-08": {
    id: "w4-08",
    challenge: "access-review",
    title: "The Workstation Nobody's Touched",
    prompt: "Find the computer account nobody can account for in Operations and disable it.",
    skill: "access",
  },
  "w4-09": {
    id: "w4-09",
    challenge: "access-review",
    title: "The Password Compliance Almost Missed",
    prompt: "Find the Compliance account with a password that never expires and fix it.",
    skill: "access",
  },
  // Phase 2's Week 0 case, The First Alert (INC-1096): one alert worked with the five Ws.
  "soc-01": { id: "soc-01", challenge: "first-alert", title: "Find the File", prompt: "Find the file an after-hours alert on the Finance share is about.", skill: "investigation" },
  "soc-02": { id: "soc-02", challenge: "first-alert", title: "When Was It Written?", prompt: "Read a file's write time and give it on the 24-hour clock.", skill: "investigation" },
  "soc-03": { id: "soc-03", challenge: "first-alert", title: "Whose File Is It?", prompt: "Read which account owns a file.", skill: "investigation" },
  "soc-04": { id: "soc-04", challenge: "first-alert", title: "What Does It Ask For?", prompt: "Read a suspicious file as text and name the vendor it targets.", skill: "investigation" },
  "soc-05": { id: "soc-05", challenge: "first-alert", title: "Check the Summary", prompt: "Count the facts in an AI alert summary that the evidence contradicts.", skill: "triage" },
  "soc-06": { id: "soc-06", challenge: "first-alert", title: "Close or Escalate?", prompt: "Decide whether an after-hours bank-detail change is closed or escalated.", skill: "triage" },
  "soc-07": { id: "soc-07", challenge: "first-alert", title: "How Long Did It Sit There?", prompt: "Work out the time to detect in minutes.", skill: "triage" },
  "soc-08": { id: "soc-08", challenge: "first-alert", title: "The Note Riley Files", prompt: "Quarantine the file and choose the ticket note Tier 2 can act on.", skill: "triage" },
  // Phase 2's seven kill chain weeks, rewritten 2026-12-21. Each week's case
  // is worked in the student's own lab against evidence the build plants.
  "rec-01": { id: "rec-01", challenge: "domain-recon", title: "How Many Names Were Tried?", prompt: "Count the made-up account names in a burst of failed sign-ins.", skill: "logs" },
  "rec-02": { id: "rec-02", challenge: "domain-recon", title: "Read the Reason", prompt: "Read the Sub Status that says a sign-in failed because the name does not exist.", skill: "logs" },
  "rec-03": { id: "rec-03", challenge: "domain-recon", title: "Trust the Directory, Not the Code", prompt: "Confirm in Active Directory how many of the guessed names really exist.", skill: "directory" },
  "rec-04": { id: "rec-04", challenge: "domain-recon", title: "Network or Keyboard?", prompt: "Tell from the Logon Type whether the guesses came over the network.", skill: "logs" },
  "rec-05": { id: "rec-05", challenge: "domain-recon", title: "The Other Batch", prompt: "Read the failure reason on failed sign-ins against real accounts.", skill: "logs" },
  "rec-06": { id: "rec-06", challenge: "domain-recon", title: "What Asking Looks Like", prompt: "Run a discovery command and read what Sysmon records for it.", skill: "logs" },
  "rec-07": { id: "rec-07", challenge: "domain-recon", title: "Name It Precisely", prompt: "Name the ATT&CK sub-technique for listing a domain group's members.", skill: "attack" },
  "rec-08": { id: "rec-08", challenge: "domain-recon", title: "What Would Make It Urgent?", prompt: "Choose the finding that would turn reconnaissance into an escalation.", skill: "triage" },
  "wpn-01": { id: "wpn-01", challenge: "know-the-payload", title: "Read the First Bytes", prompt: "Read a suspicious file's first bytes with Format-Hex.", skill: "investigation" },
  "wpn-02": { id: "wpn-02", challenge: "know-the-payload", title: "So What Is It?", prompt: "Decide what a file really is from its signature.", skill: "investigation" },
  "wpn-03": { id: "wpn-03", challenge: "know-the-payload", title: "Fingerprint It", prompt: "Hash a suspicious file with Get-FileHash.", skill: "investigation" },
  "wpn-04": { id: "wpn-04", challenge: "know-the-payload", title: "Too Small to Be a Summary", prompt: "Read a file's size and say why it cannot be what its name claims.", skill: "investigation" },
  "wpn-05": { id: "wpn-05", challenge: "know-the-payload", title: "Has Anyone Seen It?", prompt: "Read a hash's threat intelligence result on VirusTotal.", skill: "investigation" },
  "wpn-06": { id: "wpn-06", challenge: "know-the-payload", title: "The Flaw They Used Last Time", prompt: "Read a CVE's CVSS base score on NVD.", skill: "risk" },
  "wpn-07": { id: "wpn-07", challenge: "know-the-payload", title: "Built or Bought?", prompt: "Name the ATT&CK sub-technique for acquiring an exploit.", skill: "attack" },
  "wpn-08": { id: "wpn-08", challenge: "know-the-payload", title: "Turn It Into Defense", prompt: "Choose the response that turns weaponization intelligence into protection.", skill: "triage" },
  "dlv-01": { id: "dlv-01", challenge: "the-disguised-attachment", title: "What Explorer Didn't Show", prompt: "Read a disguised attachment's real extension in PowerShell.", skill: "investigation" },
  "dlv-02": { id: "dlv-02", challenge: "the-disguised-attachment", title: "When Did It Land?", prompt: "Read when a delivered file landed on the share.", skill: "investigation" },
  "dlv-03": { id: "dlv-03", challenge: "the-disguised-attachment", title: "Is There Another Copy?", prompt: "Hash every file on the shares to find copies of the attachment.", skill: "investigation" },
  "dlv-04": { id: "dlv-04", challenge: "the-disguised-attachment", title: "Would Windows Have Warned?", prompt: "Read a file's streams to tell whether Windows would warn before it opens.", skill: "investigation" },
  "dlv-05": { id: "dlv-05", challenge: "the-disguised-attachment", title: "Who Really Sent It?", prompt: "Read email headers for the look-alike domain the message came from.", skill: "investigation" },
  "dlv-06": { id: "dlv-06", challenge: "the-disguised-attachment", title: "The Check That Caught It", prompt: "Name the email check that compares the visible From address.", skill: "security" },
  "dlv-07": { id: "dlv-07", challenge: "the-disguised-attachment", title: "Name the Delivery", prompt: "Name the ATT&CK sub-technique for a phishing attachment.", skill: "attack" },
  "dlv-08": { id: "dlv-08", challenge: "the-disguised-attachment", title: "Stop the Next One", prompt: "Choose the mail change that closes the most of a delivery's gaps.", skill: "triage" },
  "exp-01": { id: "exp-01", challenge: "the-guess-that-landed", title: "One Guess Each", prompt: "Count the accounts a password spray reached.", skill: "logs" },
  "exp-02": { id: "exp-02", challenge: "the-guess-that-landed", title: "The Account That Locked", prompt: "Read the lockout event for the account it names.", skill: "logs" },
  "exp-03": { id: "exp-03", challenge: "the-guess-that-landed", title: "Did It Stop at the Lock?", prompt: "Count the attempts against a locked account to tell a person from a tool.", skill: "logs" },
  "exp-04": { id: "exp-04", challenge: "the-guess-that-landed", title: "The One That Got In", prompt: "Find the successful sign-in that lines up with a password attack.", skill: "logs" },
  "exp-05": { id: "exp-05", challenge: "the-guess-that-landed", title: "How Did It Sign In?", prompt: "Read the Logon Type on a suspicious successful sign-in.", skill: "logs" },
  "exp-06": { id: "exp-06", challenge: "the-guess-that-landed", title: "Normal, or Just Explained?", prompt: "Decide whether an account's Description explains a suspicious sign-in.", skill: "triage" },
  "exp-07": { id: "exp-07", challenge: "the-guess-that-landed", title: "The Weak Ticket", prompt: "Find the service account that handed out an RC4 Kerberos ticket.", skill: "logs" },
  "exp-08": { id: "exp-08", challenge: "the-guess-that-landed", title: "Nothing Left to Roast", prompt: "Disable a retired service account and remove its SPN, and name the technique.", skill: "attack" },
  "ins-01": { id: "ins-01", challenge: "two-ways-to-stay", title: "Not Office's Task", prompt: "Find a scheduled task named after software the server does not run.", skill: "investigation" },
  "ins-02": { id: "ins-02", challenge: "two-ways-to-stay", title: "How Often Does It Come Back?", prompt: "Read how often a persistence task repeats.", skill: "investigation" },
  "ins-03": { id: "ins-03", challenge: "two-ways-to-stay", title: "With What Rights?", prompt: "Read the RunLevel a persistence task runs with.", skill: "investigation" },
  "ins-04": { id: "ins-04", challenge: "two-ways-to-stay", title: "What Starts It?", prompt: "Read the parent process Sysmon records for a task's PowerShell.", skill: "logs" },
  "ins-05": { id: "ins-05", challenge: "two-ways-to-stay", title: "A Grant With No Paperwork", prompt: "Find the Server Admins member added with no change ticket.", skill: "access" },
  "ins-06": { id: "ins-06", challenge: "two-ways-to-stay", title: "Who Made the Change?", prompt: "Name the event ID that records a member added to a global group.", skill: "logs" },
  "ins-07": { id: "ins-07", challenge: "two-ways-to-stay", title: "Name the Task", prompt: "Name the ATT&CK sub-technique for a malicious scheduled task.", skill: "attack" },
  "ins-08": { id: "ins-08", challenge: "two-ways-to-stay", title: "Take Back the Keys", prompt: "Remove an unapproved admin grant and name the technique.", skill: "attack" },
  "cnc-01": { id: "cnc-01", challenge: "the-logging-that-went-dark", title: "Where Does It Call?", prompt: "Read the C2 destination from a persistence task's action.", skill: "investigation" },
  "cnc-02": { id: "cnc-02", challenge: "the-logging-that-went-dark", title: "Whose Address Is It?", prompt: "Name the standard that reserves a C2 destination's range.", skill: "investigation" },
  "cnc-03": { id: "cnc-03", challenge: "the-logging-that-went-dark", title: "What Lets It Out?", prompt: "Find the outbound allow rule that permits a beacon.", skill: "security" },
  "cnc-04": { id: "cnc-04", challenge: "the-logging-that-went-dark", title: "On Which Port?", prompt: "Read the port a beacon uses.", skill: "investigation" },
  "cnc-05": { id: "cnc-05", challenge: "the-logging-that-went-dark", title: "How Loud Is It?", prompt: "Work out a beacon's check-ins per day from its interval.", skill: "investigation" },
  "cnc-06": { id: "cnc-06", challenge: "the-logging-that-went-dark", title: "Name the Channel", prompt: "Name the ATT&CK technique for a non-standard port.", skill: "attack" },
  "cnc-07": { id: "cnc-07", challenge: "the-logging-that-went-dark", title: "Which Step First?", prompt: "Choose the step that stops every check-in without losing evidence.", skill: "triage" },
  "cnc-08": { id: "cnc-08", challenge: "the-logging-that-went-dark", title: "Cut the Line", prompt: "Block a C2 destination and disable the rule that let it out.", skill: "security" },
  "aoo-01": { id: "aoo-01", challenge: "what-they-came-for", title: "Something on the IT Share", prompt: "Find an archive staged on a share nobody in IT made.", skill: "investigation" },
  "aoo-02": { id: "aoo-02", challenge: "what-they-came-for", title: "Is It Really a Zip?", prompt: "Read a staged file's first bytes to say what it really is.", skill: "investigation" },
  "aoo-03": { id: "aoo-03", challenge: "what-they-came-for", title: "Take It Off the Share", prompt: "Move staged data to Quarantine and name the staging technique.", skill: "attack" },
  "aoo-04": { id: "aoo-04", challenge: "what-they-came-for", title: "Who Asked for the Passwords?", prompt: "Find the replication request that did not come from a domain controller.", skill: "logs" },
  "aoo-05": { id: "aoo-05", challenge: "what-they-came-for", title: "The Right That Matters", prompt: "Choose the replication right that returns password hashes.", skill: "directory" },
  "aoo-06": { id: "aoo-06", challenge: "what-they-came-for", title: "Name the Theft", prompt: "Name the ATT&CK sub-technique for DCSync.", skill: "attack" },
  "aoo-07": { id: "aoo-07", challenge: "what-they-came-for", title: "Make Sure We See the Next One", prompt: "Enable the auditing that records replication requests.", skill: "logs" },
  "aoo-08": { id: "aoo-08", challenge: "what-they-came-for", title: "The Whole Chain", prompt: "Choose the control that breaks a whole intrusion at its earliest working stage.", skill: "killchain" },
  "w4-10": {
    id: "w4-10",
    challenge: "access-review",
    title: "Name the Missing A",
    prompt: "Decide which piece of the Triple A the shared reception login finding was really about.",
    skill: "logs",
  },
};

export const CHALLENGE_PATHS: Record<
  MissionCatalogEntry["challenge"],
  { href: string; tab: string }
> = {
  "day-one": { href: "/range/phase-1/home-lab-challenges", tab: "operation-day-one" },
  "ticket-queue": { href: "/range/phase-1/home-lab-challenges", tab: "ticket-queue" },
  "client-data": { href: "/range/phase-1/home-lab-challenges", tab: "the-client-data-review" },
  "new-hire-week": { href: "/range/phase-1/home-lab-desk", tab: "a-new-hire-s-first-week" },
  "weekend-incident-report": { href: "/range/phase-1/week-1", tab: "the-weekend-incident-report" },
  "tuesday-after-breach": { href: "/range/phase-1/week-2", tab: "tuesday-after-the-breach" },
  "network-change": { href: "/range/phase-1/week-3", tab: "the-three-minute-job" },
  "access-review": { href: "/range/phase-1/week-4", tab: "the-quarterly-access-review" },
  "first-alert": { href: "/range/phase-2/week-0", tab: "the-first-alert" },
  "domain-recon": { href: "/range/phase-2/week-1", tab: "names-that-don-t-exist" },
  "know-the-payload": { href: "/range/phase-2/week-2", tab: "what-they-built" },
  "the-disguised-attachment": { href: "/range/phase-2/week-3", tab: "the-rebalance-summary" },
  "the-guess-that-landed": { href: "/range/phase-2/week-4", tab: "the-password-that-worked" },
  "two-ways-to-stay": { href: "/range/phase-2/week-5", tab: "still-there-tomorrow" },
  "the-logging-that-went-dark": { href: "/range/phase-2/week-6", tab: "every-fifteen-minutes" },
  "what-they-came-for": { href: "/range/phase-2/week-7", tab: "the-export-nobody-asked-for" },
};

/**
 * Challenges with at least one mission that needs the student's own lab,
 * either a change verified against it or an answer read from its live
 * state. A challenge left out of this set is answerable purely from what
 * the page already shows, so Record Your Challenge (a screen recording) has
 * nothing of the student's own work to capture there.
 *
 * The grading rules that decide this (missionGate, needsLabForAnswer) live
 * in server-only modules this file cannot import without breaking the
 * client bundle that renders the challenge tabs, so the result is a plain
 * literal here instead. check:range:challenges recomputes it from those
 * same rules and fails if this list ever drifts from them.
 */
export const HANDS_ON_CHALLENGES: ReadonlySet<MissionCatalogEntry["challenge"]> = new Set([
  "day-one",
  "ticket-queue",
  "client-data",
  "new-hire-week",
  "weekend-incident-report",
  "tuesday-after-breach",
  "network-change",
  "access-review",
  "first-alert",
  "domain-recon",
  "know-the-payload",
  "the-disguised-attachment",
  "the-guess-that-landed",
  "two-ways-to-stay",
  "the-logging-that-went-dark",
  "what-they-came-for",
]);

/** The challenge a page's "Challenge: ..." tab runs, from the page and the tab's slug. */
export function challengeAt(href: string, tab: string): MissionCatalogEntry["challenge"] | null {
  const hit = (Object.entries(CHALLENGE_PATHS) as [MissionCatalogEntry["challenge"], { href: string; tab: string }][]).find(([, p]) => p.href === href && p.tab === tab);
  return hit ? hit[0] : null;
}

export function missionHref(id: string): string {
  const mission = MISSION_CATALOG[id];
  if (!mission) return "/range";
  return `${CHALLENGE_PATHS[mission.challenge].href}#${id}`;
}

export function challengeTabHref(challenge: MissionCatalogEntry["challenge"]): string {
  const p = CHALLENGE_PATHS[challenge];
  return `${p.href}#${p.tab}`;
}

export function challengeFromMission(id: string): MissionCatalogEntry["challenge"] | null {
  if (id.startsWith("d1-")) return "day-one";
  if (/^tq-(0[1-5]|1[1-9]|20)$/.test(id)) return "ticket-queue";
  if (id.startsWith("cd-")) return "client-data";
  return MISSION_CATALOG[id]?.challenge ?? null;
}

/** Next open ticket in a challenge — last one they touched if still open. */
export function continueMissionId(challenge: MissionCatalogEntry["challenge"], results: Results): string {
  const list = Object.values(MISSION_CATALOG).filter((m) => m.challenge === challenge);
  let last: { id: string; t: number } | null = null;
  for (const m of list) {
    const r = results[m.id];
    if (!r?.at) continue;
    const t = new Date(r.at).getTime();
    if (Number.isNaN(t)) continue;
    if (!last || t > last.t) last = { id: m.id, t };
  }
  if (last && !results[last.id]?.solved) return last.id;
  return list.find((m) => !results[m.id]?.solved)?.id ?? list[0].id;
}

export function challengeHref(challenge: MissionCatalogEntry["challenge"], results: Results): string {
  return missionHref(continueMissionId(challenge, results));
}

export const CHALLENGE_LABELS: Record<MissionCatalogEntry["challenge"], string> = {
  "day-one": "Operation Day One",
  "ticket-queue": "Ticket Queue",
  "client-data": "The Client Data Review",
  "new-hire-week": "A New Hire's First Week",
  "weekend-incident-report": "The Weekend Incident Report",
  "tuesday-after-breach": "Tuesday After the Breach",
  "network-change": "The Three-Minute Job",
  "access-review": "The Quarterly Access Review",
  "first-alert": "The First Alert",
  "domain-recon": "Names That Don't Exist",
  "know-the-payload": "What They Built",
  "the-disguised-attachment": "The Rebalance Summary",
  "the-guess-that-landed": "The Password That Worked",
  "two-ways-to-stay": "Still There Tomorrow",
  "the-logging-that-went-dark": "Every Fifteen Minutes",
  "what-they-came-for": "The Export Nobody Asked For",
};

export function lastTouchedMission(results: Results): MissionCatalogEntry | null {
  let best: { id: string; t: number } | null = null;
  for (const [id, r] of Object.entries(results)) {
    if (!MISSION_CATALOG[id] || !r.at) continue;
    const t = new Date(r.at).getTime();
    if (Number.isNaN(t)) continue;
    if (!best || t > best.t) best = { id, t };
  }
  return best ? MISSION_CATALOG[best.id] : null;
}

export function nextMissions(results: Results, n = 2): MissionCatalogEntry[] {
  const last = lastTouchedMission(results);
  const challenge = last?.challenge ?? "day-one";
  const list = Object.values(MISSION_CATALOG).filter((m) => m.challenge === challenge);
  const open = list.filter((m) => !results[m.id]?.solved);
  return (open.length ? open : list).slice(0, n);
}

export function findMissionsByQuery(query: string): MissionCatalogEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return Object.values(MISSION_CATALOG);
  return Object.values(MISSION_CATALOG).filter((m) => {
    const hay = `${m.id} ${m.title} ${m.prompt} ${m.challenge}`.toLowerCase();
    return hay.includes(q) || q.includes(m.id);
  });
}

/** Tickets that need a real change in the student's lab before they can answer. */
export const LAB_GATED_MISSIONS = [
  "tq-01", "tq-02", "tq-03", "tq-04", "tq-05", "tq-11", "tq-12", "tq-13", "tq-14", "tq-15", "tq-16", "tq-17", "tq-18", "tq-19", "tq-20", "tq-21", "tq-22", "tq-23", "tq-24", "tq-25",
  "dk-02", "dk-04", "dk-05", "dk-06", "dk-07", "dk-10",
  "w1-01", "w1-02", "w1-03",
  "w2-02", "w2-04",
  "w3-04",
  "w4-01", "w4-03", "w4-04",
  "exp-08", "ins-08", "cnc-08", "aoo-03", "aoo-07",
];

/**
 * The on-the-job task each mission practices. A gated ticket seen in the lab
 * counts as proven. Built from PROOF_TICKETS, the Portfolio's own ticket-to-job
 * map, so "Work you have done" can never credit a ticket the Portfolio does
 * not, or the other way around -- a hand-kept second copy of this list drifted
 * from PROOF_TICKETS as new tickets were added, which is exactly the kind of
 * mismatch that is otherwise invisible until a student compares the two.
 */
export const MISSION_JOBS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(PROOF_TICKETS).map(([id, t]) => [id, t.job])),
  // Investigation tickets: nothing changes in the lab, so there is no portfolio job.
};
