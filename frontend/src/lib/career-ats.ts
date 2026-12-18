// The resume score, computed by rules rather than by a model: the same resume
// always gets the same score, it runs in a millisecond, and it runs in the
// browser too, so the score climbs live as the student applies fixes.
//
// What it rewards follows recruiter research: recruiters search the ATS by
// skills, titles and certifications (Jobscan, 2025), aim for about a 75-80%
// keyword match on a posting, skim titles and bullets in seconds (Ladders),
// and want bullets that say what was done, how, at what scale and the result
// (Google's X-Y-Z). The Harvard career office's format rules are checked too.

import { CAREER_AREAS, GRADE_AREAS, HARVARD_CHECKS, isWorkHeading, type CareerAreaId, type CareerGrade, type HarvardCheckId, type ResumeDoc, type ResumeSource } from "@/lib/career-check-shared";
import type { RoleId } from "@/lib/academy-certs";

// ── Skills dictionary ────────────────────────────────────────────────────
// Each skill with the other ways resumes and postings write it, so "Azure AD"
// on a resume meets "Entra ID" in a posting.

export const SKILLS: Record<string, string[]> = {
  SIEM: ["siem", "security information and event management"],
  Splunk: ["splunk"],
  "Microsoft Sentinel": ["microsoft sentinel", "azure sentinel", "sentinel"],
  QRadar: ["qradar"],
  "Elastic Stack": ["elastic", "elk", "elasticsearch", "kibana"],
  Wazuh: ["wazuh"],
  "Security Onion": ["security onion"],
  EDR: ["edr", "endpoint detection and response", "xdr"],
  CrowdStrike: ["crowdstrike", "falcon"],
  "Microsoft Defender": ["microsoft defender", "defender for endpoint", "windows defender", "defender"],
  SentinelOne: ["sentinelone"],
  Wireshark: ["wireshark"],
  tcpdump: ["tcpdump"],
  Zeek: ["zeek", "bro ids"],
  Snort: ["snort"],
  Suricata: ["suricata"],
  Nmap: ["nmap"],
  Nessus: ["nessus", "tenable"],
  OpenVAS: ["openvas"],
  Qualys: ["qualys"],
  "Burp Suite": ["burp suite", "burp"],
  Metasploit: ["metasploit"],
  "Kali Linux": ["kali linux", "kali"],
  "Active Directory": ["active directory", "ad ds", "adds"],
  "Entra ID": ["entra id", "azure ad", "azure active directory", "entra"],
  "Group Policy": ["group policy", "gpo", "gpos"],
  "Microsoft 365": ["microsoft 365", "office 365", "m365", "o365"],
  Exchange: ["exchange online", "exchange server", "exchange"],
  Intune: ["intune"],
  SCCM: ["sccm", "mecm", "configuration manager"],
  "Windows Server": ["windows server"],
  "Windows 10/11": ["windows 10", "windows 11", "windows 10/11"],
  macOS: ["macos", "mac os"],
  Linux: ["linux", "ubuntu", "red hat", "rhel", "centos", "debian"],
  PowerShell: ["powershell"],
  Bash: ["bash", "shell scripting"],
  Python: ["python"],
  SQL: ["sql", "mysql", "postgresql", "postgres", "mssql", "sql server", "sqlite", "mariadb"],
  KQL: ["kql", "kusto"],
  YARA: ["yara"],
  Sigma: ["sigma rules", "sigma"],
  "Windows Event Logs": ["windows event logs", "event logs", "event viewer", "event ids", "event id"],
  Sysmon: ["sysmon"],
  "Log analysis": ["log analysis", "log review", "analyzed logs", "analyzing logs", "reviewed logs"],
  "Incident response": ["incident response", "incident handling", "responded to incidents"],
  "Alert triage": ["alert triage", "triage", "triaged"],
  "Threat hunting": ["threat hunting", "threat hunt"],
  "Threat intelligence": ["threat intelligence", "threat intel", "cti", "ioc", "iocs", "indicators of compromise"],
  "Phishing analysis": ["phishing analysis", "phishing"],
  "Malware analysis": ["malware analysis", "malware"],
  "Vulnerability management": ["vulnerability management", "vulnerability scanning", "vulnerability assessment", "vulnerabilities"],
  "Patch management": ["patch management", "patching", "patches"],
  "MITRE ATT&CK": ["mitre att&ck", "mitre attack", "att&ck", "mitre"],
  NIST: ["nist csf", "nist 800-53", "nist 800-61", "nist"],
  "CIS Controls": ["cis controls", "cis benchmarks", "cis benchmark"],
  "Risk assessment": ["risk assessment", "risk assessments", "risk analysis"],
  "TCP/IP": ["tcp/ip", "tcp ip", "osi model", "tcp"],
  DNS: ["dns"],
  DHCP: ["dhcp"],
  VPN: ["vpn", "vpns"],
  Firewalls: ["firewall", "firewalls", "palo alto", "fortinet", "fortigate", "pfsense"],
  "IDS/IPS": ["ids/ips", "intrusion detection", "intrusion prevention", "ids", "ips"],
  VLANs: ["vlan", "vlans"],
  Subnetting: ["subnetting", "subnets", "cidr"],
  Cisco: ["cisco"],
  AWS: ["aws", "amazon web services"],
  Azure: ["microsoft azure", "azure"],
  "Cloud security": ["cloud security", "cspm", "cloud security posture"],
  CloudTrail: ["cloudtrail"],
  GuardDuty: ["guardduty"],
  "AWS Lambda": ["aws lambda", "lambda function", "lambda functions"],
  "Amazon S3": ["amazon s3", "aws s3", "s3"],
  Macie: ["macie"],
  "Security Hub": ["security hub"],
  "Azure Logic Apps": ["logic apps"],
  "Defender for Cloud": ["defender for cloud"],
  Terraform: ["terraform"],
  Kubernetes: ["kubernetes", "k8s"],
  "Zero Trust": ["zero trust"],
  "Data protection": ["data loss prevention", "dlp", "pii", "data protection"],
  "CISA KEV": ["known exploited vulnerabilities", "cisa kev"],
  SOAR: ["soar", "security orchestration"],
  "Security automation": ["security automation", "automated tagging", "automate compliance"],
  Compliance: ["compliance", "fedramp", "nist 800-53", "cmmc", "soc 2"],
  IAM: ["identity and access management", "iam", "access control", "least privilege"],
  MFA: ["mfa", "multi-factor", "multifactor", "2fa", "two-factor"],
  "Account management": ["password reset", "password resets", "reset passwords", "reset user passwords", "unlocked accounts", "unlocked user accounts", "account unlocks", "account lockout", "account lockouts", "user accounts", "account management", "account provisioning", "onboarding", "offboarding"],
  Ticketing: ["ticketing system", "ticketing", "tickets", "ticket queue"],
  ServiceNow: ["servicenow"],
  Jira: ["jira"],
  Zendesk: ["zendesk"],
  ITIL: ["itil"],
  "Remote support": ["remote support", "remote desktop", "rdp", "teamviewer"],
  Troubleshooting: ["troubleshooting", "troubleshoot", "troubleshot", "diagnosed"],
  "Customer service": ["customer service", "end users", "end-user", "end user support"],
  Hardware: ["hardware"],
  Virtualization: ["virtualization", "virtual machines", "virtual machine", "vms", "virtualbox", "proxmox"],
  VMware: ["vmware", "vsphere", "esxi"],
  "Hyper-V": ["hyper-v", "hyperv"],
  Backup: ["backup and recovery", "backups", "backup", "disaster recovery"],
  Docker: ["docker", "containers"],
  Git: ["github", "git"],
  Documentation: ["documentation", "documented", "runbook", "runbooks", "playbook", "playbooks", "knowledge base"],
  "Security+": ["comptia security+", "security+", "sec+"],
  "A+": ["comptia a+", "a+"],
  "Network+": ["comptia network+", "network+", "net+"],
  "CySA+": ["cysa+"],
  CCNA: ["ccna"],
  BTL1: ["btl1", "blue team level 1"],
  "Google Cybersecurity Certificate": ["google cybersecurity"],
};

const CERTS = new Set(["Security+", "A+", "Network+", "CySA+", "CCNA", "BTL1", "Google Cybersecurity Certificate"]);
/** A certification, by name: the dictionary's plus the families job research turns up (GIAC, CEH, CISSP and the like). */
/** A job title from a posting ("SOC Analyst"): named in a summary, never tapped into Skills. */
export const isJobTitle = (k: string) => !SKILLS[k] && /\b(analyst|technician|specialist|engineer|administrator|admin|desk|support|associate|intern|responder|operator|coordinator)\b/i.test(k);
export const isCert = (k: string) => CERTS.has(k) || /\b(certifi|giac|gcih|gsec|gcia|gpen|ceh|ethical hacker|cissp|cism|cisa|ccna|ccnp|comptia|pentest\+|sscp|oscp|az-\d{3}|sc-\d{3})|\+$/i.test(k);

/** The keywords every posting for the role tends to share. The researched role brief and a pasted job description add to these. */
export const ROLE_CORE: Record<RoleId, string[]> = {
  "help-desk": ["Ticketing", "Troubleshooting", "Active Directory", "Account management", "Windows 10/11", "Microsoft 365", "Customer service", "Remote support", "DNS", "DHCP", "Hardware", "Documentation", "A+", "MFA"],
  sysadmin: ["Windows Server", "Active Directory", "Group Policy", "PowerShell", "Linux", "DNS", "DHCP", "Virtualization", "Backup", "Patch management", "Microsoft 365", "TCP/IP", "Documentation", "Network+"],
  "soc-analyst": ["SIEM", "Splunk", "Alert triage", "Incident response", "Windows Event Logs", "Log analysis", "MITRE ATT&CK", "Phishing analysis", "EDR", "Wireshark", "TCP/IP", "Threat intelligence", "Ticketing", "Documentation", "Security+"],
  "cyber-analyst": ["Vulnerability management", "Nessus", "SIEM", "Risk assessment", "NIST", "Firewalls", "IDS/IPS", "MITRE ATT&CK", "Incident response", "Python", "Linux", "IAM", "Threat intelligence", "Security+", "CySA+"],
  "ir-analyst": ["Incident response", "NIST", "Malware analysis", "EDR", "SIEM", "Windows Event Logs", "Sysmon", "Threat hunting", "MITRE ATT&CK", "Wireshark", "Log analysis", "PowerShell", "Documentation", "Security+", "CySA+"],
};

// ── Text helpers ─────────────────────────────────────────────────────────

/** Lower case, punctuation folded to spaces, padded, so a phrase can be found as whole words. */
export function norm(s: string): string {
  return ` ${s
    // Words that look like a skill and are not one: "event IDs" is not IDS,
    // "blocked IPs" is not IPS, "information exchange" is not Exchange and
    // "Six Sigma" is not Sigma rules. Applied to aliases too, so both sides agree.
    .replace(/\bIPs\b/g, "IP addresses")
    .replace(/\b(event|user|process|session|object|record|employee|ticket)\s+ids\b/gi, "$1 id")
    .replace(/\b(information|data|key|stock|foreign|currency|knowledge|student|gift)\s+exchange\b|\bexchange\s+(of|student|program|rate)\b/gi, "interchange")
    .replace(/\bsix\s+sigma\b/gi, "sixsigma")
    // A career changer's last job, not an IT skill: ER triage, box-office tickets, a hardware store, a public defender.
    .replace(/\btriag(e|ed|ing)\s+(\d+\s+)?(patients?|residents?|callers?\s+for\s+ems|calls?\s+for\s+ems|injur\w*)\b/gi, "sorted $2$3")
    .replace(/\b(sold|selling|sells|issued|issuing|scanned|scanning|printed)\s+(\w+\s+)?tickets\b|\b(concert|movie|event|lottery|parking|speeding|airline|game|show)\s+tickets\b/gi, "passes")
    .replace(/\bhardware\s+(store|stores|retailer|department)\b/gi, "home improvement $1")
    .replace(/\bpublic\s+defender\b/gi, "public counsel")
    // A posting's legal boilerplate ("in compliance with the ADA") is not a Compliance requirement.
    .replace(/\bin\s+compliance\s+with\b/gi, "in accordance with")
    .toLowerCase()
    .replace(/&amp;/g, "&")
    .replace(/[^a-z0-9+#&]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

export const aliasesOf = (term: string) => SKILLS[term] ?? [term];

/** True when the text shows the skill under any of its names. */
export function hasSkill(normText: string, term: string): boolean {
  return aliasesOf(term).some((a) => {
    const n = norm(a);
    return n.trim().length > 0 && normText.includes(n);
  });
}

/** Dictionary skills found in a text, in the order they first appear. */
export function skillsIn(text: string): string[] {
  const n = norm(text);
  const found: { term: string; at: number }[] = [];
  for (const term of Object.keys(SKILLS)) {
    let at = -1;
    for (const a of SKILLS[term]) {
      const i = n.indexOf(norm(a));
      if (i >= 0 && (at < 0 || i < at)) at = i;
    }
    if (at >= 0) found.push({ term, at });
  }
  // "Windows 10/11" also reads as "Windows"; keep the more specific name once.
  return found.sort((a, b) => a.at - b.at).map((f) => f.term);
}

// A posting's requirement that no resume edit can meet as a keyword: a degree,
// a clearance, citizenship, years on the job, a schedule or a soft trait.
// Never a scan target: "Add if you have used them: US citizenship" helps no one.
const NOT_A_SKILL = /\b(degree|bachelor'?s?|master'?s?|associate'?s|diploma|ged|gpa|clearance|citizen(ship)?|eligib\w*|years?|yrs|communication|interpersonal|team ?player|teamwork|collaborat\w*|self[- ]starter|detail[- ]oriented|attention to detail|motivated|shifts?|weekends?|on[- ]call|overtime|travel|lift\w*|driver'?s|license|background|drug|authorization|sponsorship|written|verbal|attitude|problem[- ]solving|critical thinking|work ethic|fast[- ]paced|multitask\w*|organized|organizational|time management|adaptab\w*|flexib\w*|curious|curiosity|passion\w*|willing\w*)\b/i;

/** Maps a free-text tool or cert name onto the dictionary, or keeps it when it is short enough to search for. */
export function canon(name: string): string | null {
  const hit = skillsIn(name)[0];
  if (hit) return hit;
  if (NOT_A_SKILL.test(name) || FLUFF.test(name)) {
    FLUFF.lastIndex = 0;
    return null;
  }
  const clean = name.replace(/\(.*?\)/g, "").trim();
  return clean && clean.split(/\s+/).length <= 3 && clean.length <= 30 ? clean : null;
}

/**
 * The keywords to match against. A pasted job description wins: its own
 * skills, in the order it names them. Otherwise the role's core list plus
 * what the researched brief found in current postings.
 */
export function targetKeywords(role: RoleId, opts: { jobDescription?: string; jobKeywords?: string[]; briefTools?: string[]; briefCerts?: string[] } = {}): string[] {
  const out: string[] = [];
  const add = (k: string | null) => {
    if (k && !out.some((x) => norm(x) === norm(k))) out.push(k);
  };
  // A posting the student picked: its own requirements are the target.
  const fromJob = jobTargets(opts.jobKeywords ?? []);
  if (fromJob.length >= 3) return fromJob;
  if (opts.jobDescription && opts.jobDescription.trim().length > 40) {
    skillsIn(opts.jobDescription).forEach(add);
    if (out.length >= 6) return out.slice(0, 20);
  }
  ROLE_CORE[role].forEach(add);
  [...(opts.briefTools ?? []), ...(opts.briefCerts ?? [])].map(canon).forEach(add);
  return out.slice(0, 20);
}

/**
 * What the market asks for: every skill counted once per posting it appears
 * in, most asked first. Seen in two or more postings counts as a requirement,
 * once there are enough postings to tell; the goal roles' core skills fill in
 * when the postings are few.
 */
export function marketSkills(jobs: { keywords: string[] }[], roles: RoleId[]): { skill: string; count: number }[] {
  const counts = new Map<string, { skill: string; count: number }>();
  for (const j of jobs) {
    const seen = new Set<string>();
    for (const k of j.keywords) {
      const c = canon(k);
      if (!c) continue;
      const key = norm(c);
      if (seen.has(key)) continue;
      seen.add(key);
      const hit = counts.get(key);
      if (hit) hit.count++;
      else counts.set(key, { skill: c, count: 1 });
    }
  }
  const min = jobs.length >= 6 ? 2 : 1;
  const out = [...counts.values()].filter((x) => x.count >= min).sort((a, b) => b.count - a.count).slice(0, 16);
  for (const r of roles) {
    for (const k of ROLE_CORE[r]) {
      if (out.length >= 12) break;
      if (!out.some((x) => norm(x.skill) === norm(k))) out.push({ skill: k, count: 0 });
    }
  }
  return out;
}

/** A posting's requirement keywords as scan targets: dictionary names where known, so "SIEM tools" matches SIEM. */
export function jobTargets(keywords: string[]): string[] {
  const out: string[] = [];
  for (const k of keywords) {
    const c = canon(k);
    if (c && !out.some((x) => norm(x) === norm(c))) out.push(c);
  }
  return out.slice(0, 20);
}

/** Which of a posting's keywords a resume shows, by the same rules as the score. */
export function jobFit(doc: ResumeDoc, keywords: string[]): { matched: string[]; missing: string[]; match: number } {
  const n = norm(docText(doc));
  const matched: string[] = [];
  const missing: string[] = [];
  for (const k of keywords) (hasSkill(n, canon(k) ?? k) ? matched : missing).push(k);
  return { matched, missing, match: keywords.length ? Math.round((matched.length / keywords.length) * 100) : 0 };
}

// ── Reading the resume ───────────────────────────────────────────────────

export function docText(doc: ResumeDoc): string {
  const out = [doc.name, doc.contact.join(" | ")];
  for (const sec of doc.sections) {
    out.push(sec.heading);
    for (const en of sec.entries) out.push([en.title, en.org, en.where, en.dates].filter(Boolean).join(" · "), ...en.bullets);
    out.push(...sec.lines);
  }
  return out.join("\n");
}

const allBullets = (doc: ResumeDoc) => doc.sections.flatMap((s) => s.entries.flatMap((e) => e.bullets));
/** Sections whose bullets are facts, not actions: a GPA, coursework, what a certification covers. They are not graded as work bullets or rewritten. */
const factSection = (h: string) => isEdu(h) || isSkillsH(h) || /certif|licen[sc]e|credential|award|honou?r|language|summary|profile|objective|coursework|publication|reference/i.test(h);
/** A tools list under a project ("Tools: Splunk, Zeek, Python"): a list, not a sentence to grade or rewrite. */
const toolList = (line: string) => /^\s*(tools?|technolog(y|ies)( used)?|tech( stack)?|stack|skills?( used)?|built with|environment|languages?|platforms?|software)\s*[:\-–]/i.test(line) || ((line.match(/,/g) ?? []).length >= 3 && !bulletParts(line).verb);
/** The bullets that describe work: jobs, projects, labs, leadership and volunteering. */
const workBullets = (doc: ResumeDoc) => doc.sections.filter((s) => !factSection(s.heading)).flatMap((s) => s.entries.flatMap((e) => e.bullets)).filter((b) => !toolList(b));

const VERBS = new Set(
  "achieved administered analyzed answered applied architected assessed audited automated built captured centralized changed cleaned closed collaborated configured contained coordinated created cut debugged decreased defined delivered deployed designed detected developed diagnosed disabled documented drafted eliminated enabled enforced engineered escalated established evaluated executed expanded hardened hunted identified implemented improved increased installed instrumented integrated investigated isolated launched led maintained managed mapped migrated mentored monitored optimized organized patched performed prioritized produced programmed protected provisioned published reduced remediated replaced reported researched resolved responded restored reviewed revoked rolled saved scanned scripted secured segmented simulated solved standardized streamlined supported tested trained triaged troubleshot tuned updated upgraded validated verified wrote reset rebuilt ran set taught oversaw drove won sold held kept began made met brought built sent spent took gave found led cut fed upheld undertook withdrew rewrote".split(" "),
);
const WEAK_START = /^(responsible|duties|helped|assisted|worked|participated|tasked|in charge|involved|utilized|leveraged)\b/i;
const RESULT = /\b(reduc|cut|sav|improv|prevent|increas|decreas|resolv|eliminat|accelerat|lower|protect|block|contain|restor|stopp|clos|enabl|avoid|faster|fewer|zero|without)/i;
const HOW = /\b(using|with|via|by|through|in)\b/i;
// Digits that are not a count, size, time or rate: years, product versions,
// standard names and "24/7". "Windows 10" or "2023" is not scale.
const NOT_METRIC = /\b(?:19|20)\d{2}\b|\b(?:windows|win|office|server|microsoft|m365|o365|ipv|sha|md|tls|ssl|python|ubuntu|rhel|nist|sp|iso|cve|802|x|wd|az|sc|ms)[\s-]?\d[\d./x-]*|\b\d+\s?(?:\/|x)\s?7\b|\b365\b/gi;
// A "result" that names no outcome a reader could check.
const VAGUE_RESULT = /\b(?:improv|enabl|protect|increas|enhanc|ensur)\w*\s+(?:the\s+|our\s+)?(?:customer satisfaction|team success|efficiency|productivity|the company|company|organization|processes|operations|performance|security posture|security|quality|workflows?|success)\b/i;
/** Filler recruiters skim past: it claims a trait instead of showing work. */
export const FLUFF = /\b(?:passionate|results[- ]driven|results[- ]oriented|detail[- ]oriented|team player|self[- ]starter|hard[- ]?working|highly motivated|motivated|go[- ]getter|proven track record|track record of|think outside the box|synergy|dynamic|fast[- ]paced|excellent communication|strong communication|communication skills|people skills|various tasks|duties included|wide range of|various|numerous|a variety of|multiple tasks)\b/gi;

/** How strong one bullet is, 0 to 1, and which of the four parts it carries. */
export function bulletParts(b: string): { score: number; what: boolean; how: boolean; scale: boolean; impact: boolean; verb: boolean; weak: boolean; fluff: boolean } {
  const first = b.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") ?? "";
  const verb = VERBS.has(first) || (first.length > 4 && first.endsWith("ed") && !WEAK_START.test(b));
  const weak = WEAK_START.test(b.trim());
  const scale = /\d/.test(b.replace(NOT_METRIC, " ")) || /\b(dozens|hundreds|thousands|daily|weekly|monthly)\b/i.test(b);
  const impact = RESULT.test(b) && (scale || !VAGUE_RESULT.test(b));
  const fluff = (b.match(FLUFF) ?? []).length > 0;
  const how = HOW.test(b) || skillsIn(b).length > 0;
  const words = b.trim().split(/\s+/).length;
  const fit = words >= 8 && words <= 32;
  const score = (verb ? 0.25 : 0) + (scale ? 0.35 : 0) + (impact ? 0.2 : 0) + (how ? 0.1 : 0) + (fit ? 0.1 : 0) - (weak ? 0.15 : 0) - (fluff ? 0.2 : 0);
  return { score: Math.max(0, Math.min(1, score)), what: verb && !weak, how, scale, impact, verb, weak, fluff };
}

// A heading an ATS files correctly: it names a standard section in plain
// words ("Work History", "Leadership & Activities", "Military Experience").
// A creative one ("My Journey", "What I Bring") is the kind it misfiles.
const SECTION_WORD = /\b(experience|employment|work|history|projects?|labs?|education|academics?|skills|competenc(y|ies)|proficienc(y|ies)|technolog(y|ies)|tools|certifications?|certificates?|licen[sc]es?|credentials|training|summary|profile|objective|qualifications|leadership|activities|volunteer(ing)?|awards?|honors?|publications?|coursework|development|languages|interests|military|service|achievements|affiliations|memberships|additional|clearance|internships?|research)\b/i;
const isStandardHeading = (h: string) => {
  const clean = h.replace(/[:&|/]/g, " ").trim();
  return SECTION_WORD.test(clean) && !/\b(my|me|i|you|your)\b/i.test(clean) && clean.split(/\s+/).length <= 6;
};
const isExperience = isWorkHeading;
const isEdu = (h: string) => /education|academic/i.test(h);
const isSkillsH = (h: string) => /skill|competenc|proficienc|technolog|tools|additional|interests/i.test(h) && !isWorkHeading(h);

const yearOf = (dates: string) => {
  if (/present|current|now/i.test(dates)) return 9999;
  const ys = dates.match(/\b(19|20)\d{2}\b/g);
  return ys ? Math.max(...ys.map(Number)) : null;
};
/** A bare year, such as a graduation year: it says nothing about how the student writes dates. */
const bareYear = (dates: string) => /^\s*(?:(?:expected|anticipated|class of)\s+)?(?:19|20)\d{2}\s*$/i.test(dates);
/** Still in school or out of it within a year: the only time Education belongs at the top. */
const studentNow = (doc: ResumeDoc, now = new Date()) =>
  doc.sections
    .filter((s) => isEdu(s.heading))
    .flatMap((s) => s.entries.map((e) => `${e.dates} ${e.title}`))
    .some((d) => /present|current|expected|anticipated|in progress|candidate/i.test(d) || (yearOf(d) ?? 0) >= now.getFullYear() - 1);
const dateStyle = (dates: string) =>
  /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}/i.test(dates) ? "month" : /\b\d{1,2}\/\d{2,4}\b/.test(dates) ? "numeric" : /\d{4}/.test(dates) ? "year" : null;

export const CONTACT = {
  email: /[^\s@|]+@[^\s@|]+\.[a-z]{2,}/i,
  phone: /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/,
  linkedin: /linkedin/i,
  // "Austin, TX", "Washington, D.C." or "Remote" in any case. Capitals keep a stray comma from passing for a city.
  location: /\b[A-Z][a-zA-Z.'-]+(?: [A-Z][a-zA-Z.'-]+)*,\s?(?:[A-Z]{2}\b|D\.\s?C\.?|[A-Z][a-z]+\b)|\b(?:remote|Remote|REMOTE)\b/,
  link: /github\.com|purvex\.io|portfolio|\bhttps?:\/\/(?!(?:www\.)?linkedin)|\b[a-z0-9-]+\.(?:dev|io|me|site|tech)\b/i,
};

const half = (n: number) => Math.max(0, Math.min(10, Math.round(n * 2) / 2));

/** mode "grade" leaves keyword match out of the score; Scan (the default) keeps it. */
export type ScoreOpts = { targets: string[]; pages: number | null; hasText: boolean | null; source: ResumeSource; verifiedCount?: number; mode?: "grade" | "scan" };

/**
 * The whole grade, from the resume's structure. Every number traces to a
 * rule a student can read, and the notes say exactly what moved it.
 */
export function scoreResume(doc: ResumeDoc, o: ScoreOpts): Omit<CareerGrade, "bullets" | "resume" | "gradedAt"> {
  const text = docText(doc);
  const n = norm(text);
  const head = norm([doc.name, ...doc.contact].join(" "));
  const contactText = doc.contact.join(" | ");
  const bullets = workBullets(doc);
  const parts = bullets.map(bulletParts);
  const headings = doc.sections.map((s) => s.heading.trim());
  const words = text.split(/\s+/).filter(Boolean).length;
  const pages = o.pages ?? (words > 750 ? 2 : 1);

  // Keywords. A skill a job or project shows counts fully; one only listed in
  // Skills counts half: an ATS finds it, but a recruiter reading the bullets
  // sees no place the student used it.
  const matched = o.targets.filter((k) => hasSkill(n, k));
  const missing = o.targets.filter((k) => !hasSkill(n, k));
  const workText = norm(
    doc.sections
      .filter((s) => isExperience(s.heading) && !isSkillsH(s.heading))
      .flatMap((s) => [...s.entries.flatMap((e) => [e.title, e.org, ...e.bullets]), ...s.lines])
      .join("\n"),
  );
  const shown = matched.filter((k) => isCert(k) || hasSkill(workText, k));
  const listedOnly = matched.filter((k) => !shown.includes(k));
  const share = o.targets.length ? matched.length / o.targets.length : 0;
  const kwScore = half(Math.min(1, (o.targets.length ? (shown.length + listedOnly.length / 2) / o.targets.length : 0) / 0.8) * 10);

  // Impact
  const avg = parts.length ? parts.reduce((s, p) => s + p.score, 0) / parts.length : 0;
  const buzz = [...new Set((text.match(FLUFF) ?? []).map((w) => w.toLowerCase()))];
  const impactScore = parts.length ? half(avg * 10 - (buzz.length >= 2 ? 1 : 0)) : 1;
  const noNumber = parts.filter((p) => !p.scale).length;
  const vague = parts.filter((p) => !p.impact && RESULT.test(bullets[parts.indexOf(p)])).length;
  const weak = parts.filter((p) => p.weak).length;
  const noVerb = parts.filter((p) => !p.verb).length;

  // ATS-readable
  const standardShare = headings.length ? headings.filter(isStandardHeading).length / headings.length : 0;
  const hasExp = headings.some(isExperience);
  const hasEdu = headings.some(isEdu);
  // Harvard puts skills under ADDITIONAL as "Technical: ..." lines; any section with a skills line counts.
  const hasSkills = headings.some(isSkillsH) || doc.sections.some((s) => s.lines.some((l) => /^(technical|skills?|tools|software|languages|technologies)\b/i.test(l.trim())));
  let parseScore = o.hasText === false ? 0 : half(standardShare * 4 + (hasExp ? 2 : 0) + (hasEdu ? 1.5 : 0) + (hasSkills ? 1.5 : 0) + (pages <= 2 ? 1 : 0));
  if (o.source === "portfolio") parseScore = 10;

  // Essentials
  const email = CONTACT.email.test(contactText) || CONTACT.email.test(head);
  const phone = CONTACT.phone.test(contactText);
  const linkedin = CONTACT.linkedin.test(contactText);
  const location = CONTACT.location.test(contactText);
  const essentialsScore = half((email ? 3 : 0) + (phone ? 3 : 0) + (location ? 2 : 0) + (linkedin ? 2 : 0));

  // Proof
  const link = CONTACT.link.test(contactText) || /purvex\.io|github\.com/i.test(text);
  const certs = skillsIn(text).filter((s) => CERTS.has(s));
  const labs = doc.sections.some((s) => /project|lab/i.test(s.heading) && (s.entries.length > 0 || s.lines.some((l) => l.trim().length > 0)));
  const unlisted = !labs && (o.verifiedCount ?? 0) > 0 ? (o.verifiedCount ?? 0) : 0;
  const evidenceScore = half((link ? 4 : 0) + (certs.length ? 3 : 0) + (labs ? 3 : 0));

  const scores: Record<CareerAreaId, number> = { keywords: kwScore, impact: impactScore, parse: parseScore, essentials: essentialsScore, evidence: evidenceScore };

  // A certification cannot be added on a whim, and a job title is named, not used: both get their own advice.
  const isTitle = isJobTitle;
  const missingTitles = missing.filter(isTitle);
  const missingSkills = missing.filter((k) => !isCert(k) && !isTitle(k));
  const missingCerts = missing.filter(isCert);
  const badHeads = headings.filter((h) => !isStandardHeading(h));
  const notes: Record<CareerAreaId, string[]> = {
    keywords: [
      `${matched.length} of ${o.targets.length} keywords found · ${Math.round(share * 100)}% · Aim for 75%`,
      ...(listedOnly.length ? [`Listed but not shown in any job or project: ${listedOnly.slice(0, 5).join(" · ")} · Add a bullet where you used each`] : []),
      ...(missingSkills.length ? [`Add if you have used them: ${missingSkills.slice(0, 6).join(" · ")}`] : []),
      ...(missingCerts.length ? [`Postings also ask for ${missingCerts.slice(0, 3).join(" · ")} · List only once earned or scheduled`] : []),
      ...(missingTitles.length ? [`Name the role you want in your summary: ${missingTitles[0]}`] : []),
    ],
    impact: [
      ...(noNumber ? [`${noNumber} of ${bullets.length} bullets have no real number · Add users, hosts, alerts, tickets or time`] : []),
      ...(vague ? [`${vague} ${vague === 1 ? "bullet claims" : "bullets claim"} a result no one can check · Say what changed and by how much`] : []),
      ...(buzz.length ? [`Cut filler: ${buzz.slice(0, 4).join(" · ")} · Show it with a bullet instead`] : []),
      ...(weak ? [`${weak} ${weak === 1 ? "bullet opens" : "bullets open"} with “responsible for” or “helped” · Lead with the action`] : []),
      ...(noVerb && !weak ? [`${noVerb} ${noVerb === 1 ? "bullet does" : "bullets do"} not open with an action verb`] : []),
      ...(!bullets.length ? ["No bullets found · Add 3 to 5 under each job or project"] : []),
    ],
    parse: [
      ...(o.hasText === false ? ["No text layer · An ATS reads this PDF as blank · Export it from Word or Google Docs"] : []),
      ...(o.hasText !== false && badHeads.length && o.source !== "portfolio" ? [`Rename ${badHeads.slice(0, 3).join(" · ")} · Use Experience, Projects, Education or Skills`] : []),
      ...(!hasExp ? ["Add an Experience or Projects section"] : []),
      ...(!hasEdu ? ["Add an Education section"] : []),
      ...(!hasSkills ? ["Add a Skills section that names your tools"] : []),
      ...(pages > 2 ? [`Runs ${pages} pages · Keep it to two at most`] : []),
    ],
    essentials: [
      ...(!email ? ["Add your email at the top"] : []),
      ...(!phone ? ["Add your phone number at the top"] : []),
      ...(!location ? ["Add your city and state, or Remote"] : []),
      ...(!linkedin ? ["Add your LinkedIn URL"] : []),
    ],
    evidence: [
      ...(!link ? ["Add your PurveX portfolio or GitHub link"] : []),
      ...(!certs.length ? ["List certifications with the date earned or expected"] : []),
      ...(unlisted ? [`${unlisted} verified lab ${unlisted === 1 ? "fix is" : "fixes are"} not on your resume · Add them under Projects`] : !labs ? ["Add a Projects section with your lab work"] : []),
    ],
  };

  const table = o.mode === "grade" ? GRADE_AREAS : CAREER_AREAS;
  const areas = table.map((a) => ({ id: a.id, label: a.label, weight: a.weight, score: scores[a.id], notes: notes[a.id].slice(0, 3) }));
  const offTarget = o.mode !== "grade" && o.targets.length >= 5 && shown.filter((k) => !isCert(k)).length === 0;
  const total = Math.min(offTarget ? 69 : 100, Math.round(areas.reduce((s, a) => s + (a.score / 10) * a.weight, 0)));

  // Harvard format
  const entriesWithDates = doc.sections.flatMap((s) => s.entries.map((e) => e.dates).filter((d) => d && !bareYear(d)));
  const styles = new Set(entriesWithDates.map(dateStyle).filter(Boolean));
  // Newest first matters in work history; projects and certifications are often grouped by topic.
  const chronoOk = doc.sections.filter((s) => /experience|employment|work history/i.test(s.heading)).every((s) => {
    const ys = s.entries.map((e) => yearOf(e.dates)).filter((y): y is number => y !== null);
    return ys.every((y, i) => i === 0 || y <= ys[i - 1]);
  });
  const eduAt = headings.findIndex(isEdu);
  // "Tier I support" or "Phase I" is a numeral, not the student talking.
  const pronoun = /\b(I|me|my|I'm|I've)\b/.test(
    [...allBullets(doc), ...doc.sections.flatMap((s) => s.lines)].join(" ").replace(/\b(tier|level|phase|part|grade|class|type|stage|step|volume|chapter|war)\s+I\b/gi, "$1 one"),
  );
  const harvardPass: Record<HarvardCheckId, boolean | null> = {
    onePage: pages <= 2,
    reverseChron: doc.sections.some((s) => /experience|employment|work history/i.test(s.heading) && s.entries.filter((e) => e.dates).length > 1) ? chronoOk : null,
    // Harvard's rule is for students: after a year out, work leads and Education can follow.
    educationTop: eduAt < 0 ? false : eduAt <= 1 ? true : studentNow(doc) ? false : null,
    actionVerbs: bullets.length ? weak === 0 && noVerb / bullets.length <= 0.2 : null,
    noPronouns: !pronoun,
    consistent: entriesWithDates.length > 1 ? styles.size <= 1 : null,
  };
  const harvardNote: Record<HarvardCheckId, string> = {
    onePage: `Runs ${pages} pages · Trim the oldest lines to fit two`,
    reverseChron: "Put your latest job first under Experience",
    educationTop: eduAt < 0 ? "Add an Education section" : "Move Education up while you are a student",
    actionVerbs: "Start each bullet with a verb like Built or Resolved",
    noPronouns: "Drop I and my · Start with the verb",
    consistent: "Write every date one way · May 2025 - Present",
  };
  const harvard = HARVARD_CHECKS.map((c) => ({ id: c.id, label: c.label, pass: harvardPass[c.id], note: harvardPass[c.id] === false ? harvardNote[c.id] : "" }));

  // The fixes worth the most points, most valuable first.
  const fixes: { gain: number; text: string; area: CareerAreaId }[] = [];
  const lost = (id: CareerAreaId) => ((10 - scores[id]) / 10) * (table.find((a) => a.id === id)?.weight ?? 0);
  if (offTarget) fixes.push({ area: "evidence", gain: 100, text: "No job or project shows the skills this role asks for · Add your lab work under Projects" });
  // Skills the resume never names cost more than skills it lists but never shows.
  const kwLost = lost("keywords");
  const kwMissing = o.targets.length ? missing.length / o.targets.length : 0;
  const kwListed = o.targets.length ? listedOnly.length / 2 / o.targets.length : 0;
  // Only what an edit can add: skills, or the role's name. A missing certification takes an exam, not a fix.
  const kwFix = missingSkills.length ? `Add skills you have used · ${missingSkills.slice(0, 4).join(" · ")}` : missingTitles.length ? `Name the role you want in your summary · ${missingTitles[0]}` : "";
  if (kwFix && kwLost > 0) fixes.push({ area: "keywords", gain: (kwLost * kwMissing) / (kwMissing + kwListed || 1), text: kwFix });
  if (listedOnly.length && kwLost > 0) fixes.push({ area: "keywords", gain: (kwLost * kwListed) / (kwMissing + kwListed || 1), text: `Show where you used ${listedOnly.slice(0, 3).join(" · ")} in a bullet` });
  const toFix = Math.min(Math.max(noNumber, vague), 4);
  if (toFix && lost("impact") > 0) fixes.push({ area: "impact", gain: lost("impact"), text: `Rewrite ${toFix} ${toFix === 1 ? "bullet" : "bullets"} to show scale and result` });
  if (lost("parse") > 0) fixes.push({ area: "parse", gain: lost("parse"), text: notes.parse[0] ?? "Use standard section headings an ATS can read" });
  if (lost("essentials") > 0) fixes.push({ area: "essentials", gain: lost("essentials"), text: notes.essentials.join(" · ") });
  if (lost("evidence") > 0) fixes.push({ area: "evidence", gain: lost("evidence"), text: notes.evidence[0] ?? "" });
  const ranked = fixes
    .filter((f) => f.text)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 3);
  const fixFirst = ranked.map((f) => f.text);
  const fixPlan = ranked.map((f) => ({ area: f.area, text: f.text, points: Math.max(1, Math.round(f.gain)) }));

  // The same cut-offs as the letter: A ready, B close, C and D needs work, F rebuild.
  const band: CareerGrade["band"] = total >= 85 ? "Ready to send" : total >= 72 ? "Close" : total >= 45 ? "Needs work" : "Rebuild first";
  const headline =
    band === "Ready to send"
      ? o.mode === "grade"
        ? "Ready · Scan it for each job you apply to"
        : "Ready · Apply soon after it posts"
      : band === "Close"
        ? fixFirst.length ? "Close · A few fixes left" : "Close · Tighten the bullets"
        : band === "Needs work"
          ? "Needs work · Start with Fixes"
          : o.mode === "grade"
            ? "Rebuild first · Numbers, headings and proof"
            : "Rebuild first · Keywords, numbers and headings";

  return {
    total,
    band,
    headline,
    areas,
    harvard,
    fixFirst,
    fixPlan,
    keywords: { have: [...new Set([...matched, ...skillsIn(text)])].slice(0, 24), missing },
    targets: o.targets,
    pages: o.pages,
    source: o.source,
  };
}

/** The weakest bullets, worth rewriting first. Lines under work and project headings count too: some resumes read that way. */
export function weakestBullets(doc: ResumeDoc, max = 6): string[] {
  const lines = doc.sections.filter((s) => isExperience(s.heading) && !isSkillsH(s.heading)).flatMap((s) => s.lines.filter((l) => l.split(/\s+/).length >= 5 && !toolList(l)));
  return [...new Set([...workBullets(doc), ...lines])]
    .map((b) => ({ b, s: bulletParts(b).score }))
    .filter((x) => x.s < 1)
    .sort((a, b) => a.s - b.s)
    .slice(0, max)
    .map((x) => x.b);
}
