// The SOC Analyst Starter Checklist — the core of what a Tier 1 analyst needs on
// day one, grouped into sections. Plain, accurate, no fluff: every line says one
// true, concrete thing. Single source of truth, shared by the public resource
// page and the welcome email the lead magnet sends.

export type ChecklistItem = { term: string; note: string };
export type ChecklistSection = { title: string; blurb?: string; items: ChecklistItem[] };

export const CHECKLIST_TITLE = "The SOC Analyst Starter Checklist";
export const CHECKLIST_LEAD =
  "Everything you need to start as a Tier 1 SOC analyst — the fundamentals, the tools, the attacks to recognize, and how to work an alert.";

export const CHECKLIST_SECTIONS: ChecklistSection[] = [
  {
    title: "The job itself",
    items: [
      { term: "What a SOC does", note: "A Security Operations Center watches an organization's logs and alerts around the clock to catch attacks early." },
      { term: "Tier 1 vs Tier 2/3", note: "Tier 1 triages alerts and escalates the real ones. Tier 2 and 3 run the deeper investigation and response." },
      { term: "True vs false positive", note: "A true positive is a real problem; a false positive is an alert that turned out to be nothing. Most alerts are false positives." },
      { term: "The CIA triad", note: "The three things security protects: Confidentiality (who can see data), Integrity (data isn't changed), Availability (systems stay up)." },
    ],
  },
  {
    title: "Networking basics",
    items: [
      { term: "IP address", note: "The number that identifies a device on a network. Private ranges (10.x, 172.16–31.x, 192.168.x) are internal; anything else is the internet." },
      { term: "Ports", note: "A number that says which service a connection is for: 80/443 web, 22 SSH, 3389 RDP, 445 file sharing, 53 DNS, 25/587 email." },
      { term: "DNS", note: "The system that turns a name like example.com into an IP address. Malware often uses it to reach its server." },
      { term: "TCP vs UDP", note: "Two ways data travels. TCP confirms delivery (web, email); UDP is faster but doesn't (DNS, some streaming)." },
    ],
  },
  {
    title: "Windows and Active Directory",
    blurb: "Most companies run on Windows, so most alerts are Windows Security log events.",
    items: [
      { term: "4624 / 4625", note: "A successful and a failed sign-in. Many 4625s on one account, then a 4624, can mean a password-guessing attack worked." },
      { term: "4672", note: "A sign-in that was given admin rights. Worth checking when it's an account or time you didn't expect." },
      { term: "4688", note: "A program started, including the command that launched it. One of the most useful events for spotting bad activity." },
      { term: "4720 / 4728", note: "A new account was created, or an account was added to a privileged group like Domain Admins. Both are common attacker moves." },
      { term: "1102", note: "The Security log was cleared. This is rarely normal — look into it right away." },
      { term: "Logon types", note: "How someone signed in: type 2 is at the keyboard, type 3 is over the network, type 10 is Remote Desktop." },
    ],
  },
  {
    title: "Linux basics",
    items: [
      { term: "Where logins are logged", note: "/var/log/auth.log on Debian/Ubuntu, or /var/log/secure on Red Hat — this is where SSH sign-ins show up." },
      { term: "Commands to know", note: "grep (search text), tail (read the end of a file), ps (list running programs), ss (list connections), last (recent logins)." },
      { term: "Where attackers hide", note: "Cron jobs and startup scripts run programs automatically, so attackers use them to stay after a reboot." },
    ],
  },
  {
    title: "Logs and the SIEM",
    items: [
      { term: "What a SIEM is", note: "A tool that collects logs from across the company and lets you search them in one place. Common ones are Splunk, Elastic, and Microsoft Sentinel." },
      { term: "Searching it", note: "You filter by host, user, time, and event type to find the records that matter. This is most of the day-to-day work." },
      { term: "Log sources", note: "Different systems answer different questions: endpoints, firewalls, Active Directory, web proxy, and email." },
    ],
  },
  {
    title: "How to work an alert",
    blurb: "The same steps, on every alert.",
    items: [
      { term: "1. Validate", note: "Confirm the alert is real by reading the rule that fired and the raw log behind it, not just the alert title." },
      { term: "2. Scope", note: "Find out how big it is: one machine or many, one user or many, and how long it has been happening." },
      { term: "3. Investigate", note: "Pull the related logs and put them in order to work out what actually happened." },
      { term: "4. Contain or escalate", note: "If it's real, isolate the machine or disable the account, then hand it to Tier 2 with your notes." },
      { term: "5. Document", note: "Write down what you saw, what you did, and why. The next analyst relies on it." },
    ],
  },
  {
    title: "Attacks to recognize",
    items: [
      { term: "Phishing", note: "A fake email meant to steal a password or deliver malware. It's the most common way attackers get in." },
      { term: "Brute force / password spray", note: "Many password guesses against one account, or one common password tried against many accounts." },
      { term: "Malware and C2", note: "Malware often 'phones home' to a command-and-control server on a schedule, so repeated connections to the same outside address are a warning sign." },
      { term: "Lateral movement", note: "After getting one machine, an attacker uses it to reach others across the network." },
      { term: "Data exfiltration", note: "Stolen data being sent out — usually a large or unusual upload to an outside location." },
    ],
  },
  {
    title: "Email and phishing checks",
    items: [
      { term: "Read the headers", note: "The hidden details of an email show the real sending server, which often doesn't match the display name." },
      { term: "SPF, DKIM, DMARC", note: "Three checks that help prove an email really came from the domain it claims. If they fail, be suspicious." },
      { term: "Check links safely", note: "Look at links and attachments with a scanning tool or sandbox, never by opening them on your own computer." },
    ],
  },
  {
    title: "Threat intelligence",
    items: [
      { term: "Indicators of compromise (IOCs)", note: "Specific clues tied to an attack: a file hash, an IP address, a domain, or a URL that is known to be bad." },
      { term: "Enrichment", note: "Looking an indicator up in a service like VirusTotal to see if others have already flagged it as malicious." },
      { term: "MITRE ATT&CK", note: "A public catalog of attacker techniques. It gives you shared names to describe what an attacker did." },
    ],
  },
  {
    title: "Good habits",
    items: [
      { term: "Check what's normal first", note: "Before calling something bad, find out what is normal for that user or machine, so you don't chase harmless activity." },
      { term: "Write clear notes", note: "Record what you found and the steps you took, so anyone can follow the investigation later." },
      { term: "Escalate early when it's real", note: "If something is a real incident and above Tier 1, pass it up quickly with your notes instead of sitting on it." },
    ],
  },
];
