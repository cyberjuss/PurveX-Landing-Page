// The SOC Analyst Starter Checklist — everything a Tier 1 analyst needs on day
// one, grouped into sections: the fundamentals, the tools, the attacks, and how
// to actually work an alert. Single source of truth, shared by the public
// resource page and the welcome email the lead magnet sends.

export type ChecklistItem = { term: string; note: string };
export type ChecklistSection = { title: string; blurb?: string; items: ChecklistItem[] };

export const CHECKLIST_TITLE = "The SOC Analyst Starter Checklist";
export const CHECKLIST_LEAD =
  "Everything a Tier 1 SOC analyst needs on day one — the fundamentals, the tools, the attacks to recognize, and how to actually work an alert.";

export const CHECKLIST_SECTIONS: ChecklistSection[] = [
  {
    title: "The job itself",
    items: [
      { term: "What a SOC does", note: "Monitor, detect, triage, and escalate. The team that watches the alerts and decides what's real." },
      { term: "Tier 1 vs Tier 2/3", note: "You triage and escalate; you don't run the full investigation. Knowing when to hand off is the skill." },
      { term: "The CIA triad", note: "Confidentiality, Integrity, Availability — the three things security protects. Every incident maps to one." },
      { term: "True vs false positive", note: "Most alerts are noise. Telling the real ones apart quickly and consistently is the whole job." },
    ],
  },
  {
    title: "Networking you can't skip",
    items: [
      { term: "TCP/IP and the OSI model", note: "How data moves. You need to read a connection and know what is talking to what." },
      { term: "Common ports", note: "80/443 web, 22 SSH, 3389 RDP, 445 SMB, 53 DNS, 25/587 mail. Odd ports on odd hosts are worth a look." },
      { term: "DNS", note: "How names resolve to IPs. Beaconing to a strange domain or a flood of failed lookups can be malware phoning home." },
      { term: "Public vs private IPs", note: "Know the private ranges (10.x, 172.16–31.x, 192.168.x) so you can tell internal traffic from external." },
    ],
  },
  {
    title: "Windows and Active Directory",
    blurb: "Most enterprises run on it, so most of your alerts come from it.",
    items: [
      { term: "4624 / 4625", note: "Successful and failed logon. A burst of 4625 followed by a 4624 is a brute force that worked." },
      { term: "4672", note: "Admin-level logon. Privileged rights used where you didn't expect them is a red flag." },
      { term: "4688", note: "Process creation, with the command line. The single most useful hunting event." },
      { term: "4720 / 4728 / 4732", note: "Account created, or added to a privileged group like Domain Admins. Classic persistence and privilege escalation." },
      { term: "1102", note: "Security log cleared. Almost never legitimate — investigate immediately." },
      { term: "Logon types", note: "2 interactive, 3 network, 10 RDP. The type tells you how someone got in." },
    ],
  },
  {
    title: "Linux basics",
    items: [
      { term: "Auth logs", note: "/var/log/auth.log (Debian) or /var/log/secure (RHEL) — where failed and successful SSH logins land." },
      { term: "Core commands", note: "grep, tail, ps, ss/netstat, last, who. Enough to read a log and see what's running and connected." },
      { term: "Cron and persistence", note: "Attackers hide in crontab and startup scripts. Know where scheduled tasks live." },
    ],
  },
  {
    title: "Logs and the SIEM",
    items: [
      { term: "What a SIEM is", note: "The tool that collects logs from everywhere and lets you search them — Splunk, Elastic, or Microsoft Sentinel." },
      { term: "Write a basic query", note: "Filter by host, user, time, and event. Pivoting from one field to the next is most of the work." },
      { term: "Know your log sources", note: "Endpoints, firewall, AD, proxy, email. Know which source answers which question." },
    ],
  },
  {
    title: "How to work an alert",
    blurb: "The same loop, run on every single one.",
    items: [
      { term: "1. Validate", note: "Is the alert even real, or a known false positive? Check the rule and the raw event behind it." },
      { term: "2. Scope", note: "One host or many? One user or many? How long has it been happening?" },
      { term: "3. Investigate", note: "Pull the related logs, build the timeline, and decide what actually happened." },
      { term: "4. Contain or escalate", note: "If it's real and urgent, isolate the host or disable the account, then hand off with your notes." },
      { term: "5. Document", note: "What you saw, what you did, and why. If it isn't written down, it didn't happen." },
    ],
  },
  {
    title: "Attacks to recognize",
    items: [
      { term: "Phishing", note: "The number one way in. Check the sender, the links, the attachments, and the headers." },
      { term: "Brute force / password spray", note: "Many failed logins on one account, or one password tried against many accounts." },
      { term: "Malware and C2", note: "A host beaconing out to the same external IP on a schedule is talking to a command server." },
      { term: "Lateral movement", note: "One compromised host used to reach others — explicit-credential logons and remote execution." },
      { term: "Data exfiltration", note: "Large or unusual outbound transfers, especially to cloud storage or strange destinations." },
    ],
  },
  {
    title: "Email and phishing analysis",
    items: [
      { term: "Read the headers", note: "The real sending server and path, which often don't match the friendly 'From' name." },
      { term: "SPF, DKIM, DMARC", note: "The three checks that say whether an email really came from the domain it claims." },
      { term: "Detonate safely", note: "Check links and attachments in a sandbox or with threat intel — never on your own machine." },
    ],
  },
  {
    title: "Threat intel and IOCs",
    items: [
      { term: "Indicators of compromise", note: "Hashes, IPs, domains, and URLs tied to known-bad activity." },
      { term: "Enrichment", note: "Look up a hash or IP (VirusTotal, AbuseIPDB) to see if it is already known malicious." },
      { term: "MITRE ATT&CK", note: "The shared language for attacker behavior. Map what you see to a technique when you escalate." },
    ],
  },
  {
    title: "Habits that make the difference",
    items: [
      { term: "Verify against the environment", note: "Never assume. Check what's normal for this host or user before you call something bad." },
      { term: "Document everything", note: "Clear, repeatable notes separate a Tier 1 who gets promoted from one who doesn't." },
      { term: "Know when to escalate", note: "Raising your hand early on a real incident is a strength, not a weakness." },
    ],
  },
];
