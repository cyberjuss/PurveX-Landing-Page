import type { RoleId } from "@/lib/academy-certs";
import type { DrillEntry } from "@/lib/academy-drills";
import type { LabPassId, Results } from "@/lib/academy-score";

// The Proof Profile: confirmed lab work, written for employers and for the
// student's resume. Every item comes from a change the lab itself confirmed,
// either a Ticket Queue ticket or a lab fix in a daily drill or weekly CTF.

/** Resume bullets are written for three kinds of job. */
export type Track = "soc" | "help" | "sys";
/** One STAR part of a bullet: situation, task, action or result. */
export type StarPart = ["s" | "t" | "a" | "r", string];

/** The same six buckets the Skills section groups keywords into, so a bullet and its keywords always land in the same place. */
export type ProofGroup = "Identity and Access Management (IAM)" | "Systems Administration" | "Data Integrity and Cryptography" | "Security Monitoring" | "Networking and Infrastructure" | "Incident Response";

type Entry = {
  /** The task, said the way an employer reads it. */
  title: string;
  /** What the student did and why it mattered, one step per line. */
  actions: string[];
  keywords: string[];
  bullets: Record<Track, StarPart[]>;
  group: ProofGroup;
};

export const TRACK_FOR_ROLE: Record<RoleId, Track> = {
  "help-desk": "help",
  sysadmin: "sys",
  "soc-analyst": "soc",
  "cyber-analyst": "soc",
  "ir-analyst": "soc",
};

export const TRACK_LABEL: Record<Track, string> = { soc: "SOC Analyst", help: "Help Desk", sys: "Sysadmin" };

const CATALOG: Record<string, Entry> = {
  "lockout-policy": {
    title: "Enforced an account lockout policy against password guessing",
    actions: ["Configured a domain lockout threshold, capping how many passwords an attacker can try on one account", "Set lockout duration and counter reset to slow guessing without locking real users out for long", "Validated the policy on the domain controller so it applied to every account"],
    keywords: ["Account Lockout Policy", "Group Policy (GPO)"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Hardened"], ["s", "an Active Directory domain"], ["t", "against password guessing"], ["a", "by enforcing account lockout after repeated failed sign-ins,"], ["r", "a fix confirmed by an automated lab check."]],
      help: [["a", "Strengthened"], ["s", "domain sign-in security"], ["t", "against guessed passwords"], ["a", "by setting an account lockout policy,"], ["r", "so repeated guesses trigger a lockout."]],
      sys: [["a", "Configured"], ["s", "Group Policy account lockout"], ["t", "to stop password guessing,"], ["r", "verified by an automated lab check."]],
    },
  },
  "password-policy": {
    title: "Strengthened the domain password policy",
    actions: ["Raised the minimum password length, making stolen password hashes far slower to crack", "Enforced complexity requirements through Group Policy across every domain account", "Validated the new policy on the domain controller"],
    keywords: ["Password Policy", "Group Policy (GPO)"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Raised"], ["s", "the domain password standard"], ["a", "to a 12-character minimum with complexity,"], ["r", "cutting the risk of cracked passwords."]],
      help: [["a", "Tightened"], ["s", "password rules for all users"], ["a", "with a longer minimum and complexity,"], ["r", "reducing reset-prone weak passwords."]],
      sys: [["a", "Configured"], ["s", "the domain password policy in Group Policy"], ["a", "with a 12-character minimum and complexity,"], ["r", "raising the standard for every domain account."]],
    },
  },
  "enable-auditing": {
    title: "Closed a security auditing gap for incident investigation",
    actions: ["Identified a missing category in the domain's advanced audit policy that left sign-ins and changes unrecorded", "Enabled success and failure auditing through Group Policy, giving investigators the events needed to trace an incident"],
    keywords: ["Security Auditing", "Advanced Audit Policy", "Windows Event Logs"],
    group: "Security Monitoring",
    bullets: {
      soc: [["a", "Enabled"], ["s", "missing Windows security auditing on a domain controller"], ["t", "to support incident investigations,"], ["r", "so key events are logged."]],
      help: [["a", "Turned on"], ["s", "Windows security auditing"], ["r", "so account and sign-in events are recorded for review."]],
      sys: [["a", "Configured"], ["s", "advanced audit policy on a domain controller,"], ["r", "giving investigators a usable log."]],
    },
  },
  "enable-script-block-logging": {
    title: "Enabled PowerShell script-block logging for command-level visibility",
    actions: ["Identified that process-creation auditing alone only shows that powershell.exe launched, not what it was told to do", "Enabled script-block logging through the PowerShell policy registry key, the same change Group Policy makes through its GUI", "Confirmed the setting by finding a real 4104 event holding the full text of a command it ran"],
    keywords: ["PowerShell Logging", "Windows Event Logs", "Endpoint Visibility"],
    group: "Security Monitoring",
    bullets: {
      soc: [["a", "Enabled"], ["s", "PowerShell script-block logging on a domain controller"], ["t", "to capture command text, not just that a process ran,"], ["r", "confirmed by a real 4104 event."]],
      help: [["a", "Turned on"], ["s", "PowerShell's own command logging"], ["r", "so what a script actually ran is recorded, not just that it did."]],
      sys: [["a", "Configured"], ["s", "script-block logging through the PowerShell policy registry key,"], ["r", "the same setting Group Policy's GUI writes."]],
    },
  },
  "log-retention": {
    title: "Extended Security log retention for forensic readiness",
    actions: ["Assessed Security log capacity against how long investigations need evidence", "Increased the maximum log size so sign-in evidence lasts long enough to investigate an intrusion found weeks later"],
    keywords: ["Log Management", "Windows Event Logs"],
    group: "Security Monitoring",
    bullets: {
      soc: [["a", "Extended"], ["s", "Security log retention on a domain controller"], ["t", "for later investigations,"], ["r", "keeping sign-in evidence available longer."]],
      help: [["a", "Increased"], ["s", "the Security log size"], ["r", "so older sign-in events stay available."]],
      sys: [["a", "Resized"], ["s", "the Windows Security log"], ["r", "to keep events long enough to investigate."]],
    },
  },
  "admin-password-policy": {
    title: "Applied a stricter password policy to privileged accounts",
    actions: ["Created a fine-grained password policy (PSO) for the accounts that can change the whole domain", "Scoped it to administrative accounts, leaving standard users on the domain policy", "Required longer passwords and tighter lockout, raising the bar on the accounts attackers want most"],
    keywords: ["Fine-Grained Password Policies (FGPP)", "Privileged Account Security"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Hardened"], ["s", "privileged accounts"], ["a", "with a fine-grained password policy and strict lockout,"], ["r", "raising the bar on accounts that can change the domain."]],
      help: [["a", "Applied"], ["s", "a stricter password policy to admin accounts,"], ["r", "protecting accounts with domain-wide access."]],
      sys: [["a", "Implemented"], ["s", "a fine-grained password policy for admin accounts,"], ["r", "requiring longer passwords than standard users."]],
    },
  },
  "lockout-threshold": {
    title: "Tuned a detection-style threshold for a high-value department",
    actions: ["Weighed the trade-off between a lockout threshold strict enough to resist password guessing and loose enough not to lock out typo-prone users", "Created a fine-grained password policy for a department handling client funds", "Set the lockout threshold within a defensible band, applying the same reasoning used to tune a SIEM detection threshold"],
    keywords: ["Fine-Grained Password Policies (FGPP)", "Detection Tuning", "False Positive / False Negative Trade-off"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Tuned"], ["s", "a department's lockout threshold"], ["r", "to balance guessing resistance against false lockouts, the same trade-off behind a detection threshold."]],
      help: [["a", "Set"], ["s", "a stricter password policy for a high-value department"], ["r", "without increasing routine lockout tickets."]],
      sys: [["a", "Implemented"], ["s", "a fine-grained password policy"], ["t", "scoped to one department"], ["a", "with a lockout threshold chosen for a defensible balance,"], ["r", "deterring guesses without avoidable staff lockouts."]],
    },
  },
  "harden-account": {
    title: "Remediated a Kerberos pre-authentication weakness",
    actions: ["Identified an account without Kerberos pre-authentication, exposed to offline password cracking", "Required pre-authentication and a password, so no one on the network can request crackable data for it"],
    keywords: ["Kerberos", "Security Hardening"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Remediated"], ["s", "an account open to offline password cracking"], ["a", "by requiring Kerberos pre-authentication and a password,"], ["r", "blocking unauthenticated requests for crackable tickets."]],
      help: [["a", "Secured"], ["s", "a weakly configured account"], ["a", "by requiring a password and Kerberos pre-authentication,"], ["r", "closing its unauthenticated ticket-request path."]],
      sys: [["a", "Hardened"], ["s", "an Active Directory account"], ["a", "by clearing unsafe account flags,"], ["r", "requiring authentication before service tickets are issued."]],
    },
  },
  "group-access": {
    title: "Provisioned access through role-based group membership",
    actions: ["Identified the security group mapped to the requested resource", "Granted access through that group instead of direct rights, giving the user only what the role needs", "Confirmed the membership in the directory, keeping access easy to review and remove later"],
    keywords: ["Role-Based Access Control (RBAC)", "Least Privilege"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Granted"], ["s", "a user's missing access"], ["a", "through the correct security group instead of admin rights,"], ["r", "keeping least privilege intact."]],
      help: [["a", "Resolved"], ["s", "a missing-access ticket"], ["a", "by adding the user to the right security group,"], ["r", "restoring access without over-granting."]],
      sys: [["a", "Managed"], ["s", "Active Directory group membership"], ["t", "to grant access by role"], ["a", "instead of assigning rights directly,"], ["r", "making role changes easier to review and remove."]],
    },
  },
  "enable-account": {
    title: "Diagnosed and resolved a user sign-in failure",
    actions: ["Checked the account state before acting, telling a disabled, locked, or expired account apart", "Applied the fix the account actually needed, not the one the caller named", "Confirmed in the directory that the account was active again"],
    keywords: ["Account Management", "Troubleshooting"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Investigated"], ["s", "a user sign-in failure"], ["a", "by checking account state before acting,"], ["r", "telling a disabled account from a lockout."]],
      help: [["a", "Resolved"], ["s", "a sign-in ticket"], ["a", "by inspecting the account first"], ["r", "and applying the fix it actually needed."]],
      sys: [["a", "Restored"], ["s", "a blocked Active Directory account"], ["a", "after verifying its state,"], ["r", "and confirmed it was active again."]],
    },
  },
  "create-user": {
    title: "Onboarded a new hire to naming and access standards",
    actions: ["Created the account in the correct department OU so the right policies applied from day one", "Assigned the role-required security group", "Removed the leftover intern's staff-group access and disabled the account while preserving its directory record", "Removed the backup service account from the staff group while leaving it enabled"],
    keywords: ["User Provisioning", "Organizational Units (OUs)"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Provisioned"], ["s", "a new hire account"], ["a", "with role-based access,"], ["r", "and safely removed stale staff access while preserving account history and the active backup service."]],
      help: [["a", "Onboarded"], ["s", "a new employee in Active Directory,"], ["a", "creating the account to the naming standard with the right group,"], ["r", "so their initial access matched the role."]],
      sys: [["a", "Provisioned"], ["s", "a new Active Directory account"], ["a", "to the naming standard in the correct OU and group,"], ["r", "and deprovisioned stale staff access without deleting the intern's record or disabling the backup service."]],
    },
  },
  "fix-ou": {
    title: "Processed a department transfer and removed legacy access",
    actions: ["Moved the account to the new department's OU so the right policies applied", "Replaced the previous department group with the new one, removing access the new role did not need", "Confirmed no access to the former department remained"],
    keywords: ["Organizational Units (OUs)", "Least Privilege"],
    group: "Systems Administration",
    bullets: {
      soc: [["a", "Remediated"], ["s", "leftover access for a transferred employee"], ["a", "by moving the account to the correct OU and department group,"], ["r", "enforcing least privilege."]],
      help: [["a", "Processed"], ["s", "a department transfer in Active Directory,"], ["a", "moving the user to the correct OU and group,"], ["r", "so access matched the org chart."]],
      sys: [["a", "Corrected"], ["s", "a misplaced Active Directory account"], ["a", "by moving it to the right OU and group,"], ["r", "so the right policies applied."]],
    },
  },
  "least-privilege": {
    title: "Revoked unnecessary privileges in an access review",
    actions: ["Reviewed group membership against the user's role", "Removed access the role did not require, limiting what a stolen sign-in for the account could reach"],
    keywords: ["Least Privilege", "Access Reviews"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Reduced"], ["s", "excess privileges on an account"], ["a", "by reviewing group membership and removing unneeded access,"], ["r", "shrinking the attack surface."]],
      help: [["a", "Cleaned up"], ["s", "a user's access"], ["a", "by removing a group their role did not need,"], ["r", "leaving only job-required access."]],
      sys: [["a", "Enforced"], ["s", "least privilege in Active Directory"], ["a", "by auditing group membership and removing unneeded access,"], ["r", "limiting what a compromised sign-in could reach."]],
    },
  },
  offboard: {
    title: "Offboarded a departing user while preserving audit history",
    actions: ["Disabled the account instead of deleting it, stopping sign-ins while keeping history for auditors and investigators", "Confirmed in the directory that the account could no longer sign in"],
    keywords: ["User Deprovisioning"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Contained"], ["s", "a departed user's access"], ["a", "by disabling the account instead of deleting it,"], ["r", "keeping it for audit."]],
      help: [["a", "Offboarded"], ["s", "a departed employee"], ["a", "by disabling the account,"], ["r", "stopping sign-ins while preserving its audit history."]],
      sys: [["a", "Offboarded"], ["s", "a user account"], ["a", "by disabling it instead of deleting it,"], ["r", "keeping the object for audit."]],
    },
  },
  "service-account": {
    title: "Documented a service account's approved operating window",
    actions: ["Located the approved run hours for the service account", "Recorded them on the account, giving the SOC a baseline so off-hours sign-ins stand out"],
    keywords: ["Service Account Management"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Documented"], ["s", "a service account's approved run window"], ["t", "for auditors,"], ["r", "so off-hours logons stand out."]],
      help: [["a", "Updated"], ["s", "a service account record"], ["a", "with its approved run window,"], ["r", "so off-hours sign-ins can be checked against it."]],
      sys: [["a", "Managed"], ["s", "a service account"], ["a", "by recording its approved run window,"], ["r", "supporting audit and monitoring."]],
    },
  },
  "stale-objects": {
    title: "Retired an inactive directory object",
    actions: ["Confirmed from its sign-in history and its asset notes that nobody had used the object in months", "Disabled it instead of deleting it, removing an unused sign-in nobody would notice being misused while keeping the record"],
    keywords: ["Account Lifecycle Management"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Disabled"], ["s", "an inactive account"], ["t", "to reduce the attack surface,"], ["r", "after confirming months without a sign-in."]],
      help: [["a", "Retired"], ["s", "an unused account"], ["a", "after confirming months of inactivity,"], ["r", "removing an unused sign-in path from the directory."]],
      sys: [["a", "Retired"], ["s", "stale Active Directory objects"], ["a", "inactive for months,"], ["r", "keeping the directory clean."]],
    },
  },
  "password-hygiene": {
    title: "Restored password expiration on an exempt account",
    actions: ["Identified an account exempt from password expiration", "Removed the exemption, putting the account back under the domain's password policy like every other account"],
    keywords: ["Password Policy"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Closed"], ["s", "a password-policy exception"], ["a", "by removing a non-expiring setting from an account,"], ["r", "restoring the domain's normal password-expiry policy."]],
      help: [["a", "Corrected"], ["s", "an account set to never expire its password,"], ["r", "restoring the domain's standard password rules."]],
      sys: [["a", "Enforced"], ["s", "password expiration"], ["a", "by clearing Password never expires on an account,"], ["r", "returning it to the domain's password policy."]],
    },
  },
  "dns-fix": {
    title: "Restored name resolution for a file server",
    actions: ["Traced a share that worked by IP but not by name to a DNS record pointing at a dead address", "Corrected the record so the name resolved to the right server again"],
    keywords: ["DNS", "Network Troubleshooting"],
    group: "Networking and Infrastructure",
    bullets: {
      soc: [["a", "Diagnosed"], ["s", "a file share outage"], ["a", "to a bad DNS record"], ["r", "and restored name resolution."]],
      help: [["a", "Resolved"], ["s", "a shared drive that would not open by name"], ["a", "by correcting its DNS record,"], ["r", "restoring access through the server's hostname."]],
      sys: [["a", "Corrected"], ["s", "an A record in Windows DNS"], ["r", "so clients reached the file server by name."]],
    },
  },
  "firewall-rule": {
    title: "Tightened firewall rules to the traffic that is needed",
    actions: ["Reviewed a rule that allowed more traffic than the service required, or an outbound connection to a destination nobody approved", "Disabled or narrowed the rule, or blocked the destination, then verified required services still worked"],
    keywords: ["Windows Defender Firewall", "Attack Surface Reduction"],
    group: "Networking and Infrastructure",
    bullets: {
      soc: [["a", "Tightened"], ["s", "an over-broad firewall rule"], ["a", "after verifying the required traffic,"], ["r", "reducing exposure without disrupting the service."]],
      help: [["a", "Reviewed"], ["s", "a firewall rule that allowed broader traffic than needed"], ["r", "and applied the approved scope."]],
      sys: [["a", "Restricted"], ["s", "firewall access"], ["t", "to approved sources after checking service dependencies,"], ["r", "preserving required network access."]],
    },
  },
  "access-audit": {
    title: "Removed access that outlived its purpose in an access review",
    actions: ["Traced a help desk account's access to Compliance case files back to a one-off audit task that had ended months earlier", "Found the group that was still granting it, using the account's Member Of list and Description", "Removed that membership, leaving the access the account's own role needs"],
    keywords: ["Access Review", "Least Privilege", "Privilege Creep"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Revoked"], ["s", "a help desk account's access to Compliance case files"], ["t", "left over from a finished one-off audit task,"], ["r", "closing access its role never needed."]],
      help: [["a", "Removed"], ["s", "a coworker's leftover access to another department's files"], ["r", "once the task it was granted for had ended."]],
      sys: [["a", "Audited"], ["s", "group membership"], ["t", "for access that outlived its approved purpose,"], ["r", "and removed it while keeping the role's normal access."]],
    },
  },
  "gpo-scope": {
    title: "Applied a security policy to the right department with Group Policy",
    actions: ["Found a screen lock GPO linked to the wrong department OU", "Linked it to Finance and removed the wrong link, so the policy reached the users it was written for"],
    keywords: ["Group Policy (GPO)", "Organizational Units (OUs)"],
    group: "Systems Administration",
    bullets: {
      soc: [["a", "Fixed"], ["s", "a failed screen lock control"], ["a", "by correcting where its GPO was linked,"], ["r", "so Finance devices receive the intended policy."]],
      help: [["a", "Resolved"], ["s", "screens that never locked"], ["a", "by linking the right Group Policy to Finance,"], ["r", "bringing those workstations under the control."]],
      sys: [["a", "Re-scoped"], ["s", "a Group Policy Object"], ["r", "from the wrong OU to the department it was built for."]],
    },
  },
  "contain-wire-credential": {
    title: "Recovered a credential from a network capture and contained the account",
    actions: ["Captured a recurring job and read the service account and password it sent over the network in the clear", "Disabled the exposed account, removed the job and the sudo access that let it run unprompted, and named the encrypted protocol it should have used"],
    keywords: ["Network Traffic Analysis", "Wireshark", "Credential Exposure", "Incident Response"],
    group: "Incident Response",
    bullets: {
      soc: [["a", "Captured and analysed"], ["s", "a service account signing in over cleartext LDAP"], ["r", "and contained the exposed credential."]],
      help: [["a", "Identified"], ["s", "a job sending a password in the clear"], ["a", "and disabled the exposed account,"], ["r", "blocking further sign-ins while remediation continues."]],
      sys: [["a", "Traced"], ["s", "a recurring job to an unencrypted directory bind"], ["r", "and recommended LDAPS to protect the credential."]],
    },
  },
  "verify-build-integrity": {
    title: "Verified a software build against its published checksum",
    actions: ["Hashed three mirrors of a VPN client download and found the one that failed the published SHA-256 checksum", "Quarantined that copy, an unsigned build, keeping it as evidence"],
    keywords: ["Cryptographic Hashing (SHA-256)", "File Integrity", "Software Supply Chain", "Incident Response"],
    group: "Data Integrity and Cryptography",
    bullets: {
      soc: [["a", "Verified"], ["s", "installer mirrors against a published checksum"], ["r", "and quarantined the altered, unsigned build."]],
      help: [["a", "Checked"], ["s", "three copies of an update"], ["a", "with SHA-256 and quarantined the one that failed,"], ["r", "keeping the unsigned build out of deployment."]],
      sys: [["a", "Validated"], ["s", "a software build's integrity"], ["t", "against its published hash,"], ["r", "catching an unsigned copy before rollout."]],
    },
  },
  "quarantine-file": {
    title: "Quarantined a suspicious file on a file share",
    actions: ["Found a file that did not belong on the share, such as a program disguised as a PDF invoice or an archive staged for exfiltration", "Moved it to quarantine without opening it, keeping it as evidence"],
    keywords: ["Malware Triage", "Incident Response"],
    group: "Incident Response",
    bullets: {
      soc: [["a", "Quarantined"], ["s", "a suspicious file"], ["r", "on a shared drive while preserving it as evidence."]],
      help: [["a", "Removed"], ["s", "a suspicious file from a shared drive"], ["a", "without opening it,"], ["r", "preserving it for review without executing it."]],
      sys: [["a", "Isolated"], ["s", "a suspicious file on a file server"], ["r", "for investigation."]],
    },
  },
  "reduce-kerberoast-exposure": {
    title: "Decommissioned a retired service account and its SPN",
    actions: ["Read a real Kerberos service ticket request and identified the weak RC4 encryption behind it", "Confirmed with the service owner that the reporting job and its dependencies were retired", "Disabled the unused account and removed its obsolete SPN, closing this account's SPN-based ticket-request path"],
    keywords: ["Kerberoasting", "Service Principal Names (SPN)", "Credential Access"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Decommissioned"], ["s", "a retired Kerberoastable service account"], ["a", "after confirming its dependencies were retired,"], ["r", "disabling it and removing its obsolete SPN."]],
      help: [["a", "Retired"], ["s", "an unused service account"], ["a", "after confirming the job had no dependencies,"], ["r", "preserving the directory record for review."]],
      sys: [["a", "Reduced"], ["s", "the domain's Kerberoasting exposure"], ["a", "by disabling a retired account and removing its obsolete SPN,"], ["r", "without changing active services."]],
    },
  },
  "group-type": {
    title: "Corrected a group that could not grant permissions",
    actions: ["Diagnosed a distribution group being used for access control, which cannot grant permissions", "Converted it to a security group so the permissions assigned to it took effect"],
    keywords: ["Security Groups"],
    group: "Systems Administration",
    bullets: {
      soc: [["a", "Fixed"], ["s", "an access gap"], ["a", "by converting a distribution group to a security group,"], ["r", "allowing its assigned permissions to take effect."]],
      help: [["a", "Resolved"], ["s", "an access issue"], ["a", "by converting a distribution group to a security group,"], ["r", "so members can use the permissions assigned to it."]],
      sys: [["a", "Converted"], ["s", "a distribution group to a security group"], ["r", "so it could grant permissions."]],
    },
  },
  "server-admin-request": {
    title: "Verified a privileged-access request against the group's real scope before granting it",
    actions: ["Read the access-level group's own Description instead of taking the requester's word for what it grants", "Found the request asked for more access than the actual need required", "Left group membership unchanged and reported the access level the group actually grants"],
    keywords: ["Access Reviews", "Least Privilege"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Verified"], ["s", "a privileged-access request"], ["t", "against the target group's documented scope"], ["a", "before granting it,"], ["r", "declining an over-broad grant."]],
      help: [["a", "Checked"], ["s", "an admin-rights request"], ["a", "against the group's own Description"], ["r", "before approving or denying it."]],
      sys: [["a", "Audited"], ["s", "a privileged group's documented scope"], ["t", "against an access request,"], ["r", "and left membership unchanged once it asked for too much."]],
    },
  },
  "computer-ou": {
    title: "Restored Group Policy reach to a workstation by correcting its OU",
    actions: ["Found a new laptop sitting in the default Computers container, where no linked Group Policy could reach it", "Moved the computer object into its department's Workstations OU", "Confirmed in the directory that it now sat in the correct OU"],
    keywords: ["Organizational Units (OUs)", "Group Policy (GPO)"],
    group: "Systems Administration",
    bullets: {
      soc: [["a", "Diagnosed"], ["s", "a workstation missing its department's Group Policy"], ["a", "to a default OU placement,"], ["r", "and moved it so the policy reached it."]],
      help: [["a", "Fixed"], ["s", "a new laptop's missing drive maps"], ["a", "by moving it into its department's OU,"], ["r", "restoring its path to the department's Group Policy."]],
      sys: [["a", "Moved"], ["s", "a computer object"], ["t", "from the default Computers container to its department's Workstations OU,"], ["r", "restoring Group Policy inheritance."]],
    },
  },
  "scoped-access-group": {
    title: "Built a least-privilege access group for sensitive client records",
    actions: ["Identified the four roles that actually needed to read the client register, and no others", "Created a new security group holding exactly those four accounts", "Audited the share's existing permissions and reported the broader group it was still open to"],
    keywords: ["Role-Based Access Control (RBAC)", "Least Privilege", "Access Reviews"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Built"], ["s", "a least-privilege access group for client records"], ["a", "scoped to exactly the four roles that needed it,"], ["r", "and flagged the share's existing over-broad permission."]],
      help: [["a", "Created"], ["s", "a new security group for sensitive client data"], ["a", "limited to the four approved roles,"], ["r", "keeping access scoped to staff who need the records."]],
      sys: [["a", "Provisioned"], ["s", "a scoped security group in Active Directory"], ["t", "for a sensitive file share,"], ["r", "and audited its existing share permissions for over-exposure."]],
    },
  },
  "force-password-reset": {
    title: "Contained a credential exposed by a third-party breach",
    actions: ["Matched a shared password hash from a breached vendor's export to two internal accounts using a hash dictionary attack in CyberChef", "Recovered the plaintext password both accounts shared", "Forced a password change at next sign-in on both accounts before it could be reused against them"],
    keywords: ["Incident Response", "Password Policy", "Cryptographic Hashing (SHA-256)"],
    group: "Incident Response",
    bullets: {
      soc: [["a", "Matched"], ["s", "a password hash from a third-party breach export"], ["t", "to two internal accounts,"], ["a", "recovered the shared password,"], ["r", "and forced a reset on both before it could be reused."]],
      help: [["a", "Identified"], ["s", "two accounts sharing a password exposed in a vendor breach"], ["a", "and required a password change at next sign-in on both,"], ["r", "blocking reuse of the exposed password after that sign-in."]],
      sys: [["a", "Investigated"], ["s", "a vendor breach export"], ["t", "to find a reused password on two domain accounts,"], ["r", "and forced both to reset before the exposure spread."]],
    },
  },
  "retire-shared-login": {
    title: "Eliminated a shared login account used for daily sign-ins",
    actions: ["Identified a shared front-desk account signed into by multiple staff, with no way to trace an action back to one person", "Disabled the account, closing an identity nobody could be individually accountable for", "Confirmed in the directory that it could no longer sign in"],
    keywords: ["Account Lifecycle Management", "Least Privilege"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Retired"], ["s", "a shared front-desk login"], ["t", "used by multiple staff with no individual accountability,"], ["r", "closing an identity an attacker could hide behind."]],
      help: [["a", "Disabled"], ["s", "a shared login account"], ["r", "that several staff signed into, removing an accountability risk."]],
      sys: [["a", "Decommissioned"], ["s", "a shared Active Directory account"], ["a", "used for daily sign-ins by more than one employee,"], ["r", "restoring individual accountability for future sign-ins."]],
    },
  },
  "remove-temp-admin": {
    title: "Revoked an expired emergency Domain Admin grant",
    actions: ["Found an account still holding Domain Admins membership from a project that had already ended", "Removed it from Domain Admins, closing one more path to a full domain compromise", "Confirmed in the directory the account kept only its standard access"],
    keywords: ["Privileged Account Security", "Least Privilege"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Revoked"], ["s", "an expired emergency Domain Admins grant"], ["t", "left over from a finished project,"], ["r", "closing a path to full domain compromise."]],
      help: [["a", "Removed"], ["s", "a leftover admin-level grant"], ["a", "that outlasted the project,"], ["r", "closing unneeded full-domain administrator access."]],
      sys: [["a", "Audited"], ["s", "Domain Admins membership"], ["t", "for expired temporary grants,"], ["a", "and removed one still active past its need,"], ["r", "leaving the account with standard access only."]],
    },
  },
  "new-hire-password-reset": {
    title: "Reset a new hire's forgotten temporary password",
    actions: ["Reset the account's password after the new hire lost the temporary one HR had given over the phone", "Required the password to be changed at the next sign-in, so the temporary value could not be reused", "Confirmed on the account's raw attributes that the forced change was still pending"],
    keywords: ["Account Management", "Troubleshooting"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Resolved"], ["s", "a new hire's sign-in failure"], ["a", "by resetting the password and forcing a change at next logon,"], ["r", "confirmed on the account's raw attributes."]],
      help: [["a", "Reset"], ["s", "a new employee's forgotten temporary password"], ["a", "and required a change at next sign-in,"], ["r", "letting them replace the temporary password at first use."]],
      sys: [["a", "Reset"], ["s", "a user account's password"], ["t", "for a new hire,"], ["a", "forcing a change at next logon and verifying it on the account's attributes,"], ["r", "so the temporary password cannot remain in use."]],
    },
  },
  "onboard-correct-department": {
    title: "Corrected a new hire's department placement and group access",
    actions: ["Found a new hire's account sitting in the wrong department's OU, so the wrong policies applied and the right ones did not", "Moved the account to its correct department OU and swapped it onto that department's access group", "Confirmed the account was out of the old department's group, in the new one, and still enabled"],
    keywords: ["Organizational Units (OUs)", "Least Privilege"],
    group: "Systems Administration",
    bullets: {
      soc: [["a", "Corrected"], ["s", "a new hire's department placement"], ["a", "by moving the account to the right OU and swapping its access group,"], ["r", "confirmed the old department's access was gone."]],
      help: [["a", "Fixed"], ["s", "a new employee's missing department access"], ["a", "by moving the account to its OU and group,"], ["r", "removing the one it was wrongly left in."]],
      sys: [["a", "Transferred"], ["s", "a new hire's Active Directory account"], ["t", "to its correct department OU and group,"], ["r", "and confirmed the account was enabled with no leftover access."]],
    },
  },
  "decommission-vendor-account": {
    title: "Decommissioned a breached vendor's integration account",
    actions: ["Identified a third-party integration account still enabled after its vendor disclosed a breach", "Disabled the account rather than waiting for the integration's scheduled retirement", "Confirmed in the directory that it could no longer sign in"],
    keywords: ["Incident Response", "Account Lifecycle Management"],
    group: "Incident Response",
    bullets: {
      soc: [["a", "Decommissioned"], ["s", "a third-party integration account"], ["t", "after its vendor disclosed a breach,"], ["r", "closing the exposure instead of waiting for a scheduled retirement."]],
      help: [["a", "Disabled"], ["s", "a vendor integration account"], ["t", "after its vendor reported a breach,"], ["r", "blocking further sign-ins with the exposed account."]],
      sys: [["a", "Audited"], ["s", "a third-party integration account"], ["t", "against an active vendor breach notice"], ["a", "and disabled it ahead of schedule,"], ["r", "blocking sign-ins before its planned retirement."]],
    },
  },
  "document-ticket": {
    title: "Recorded a service-desk fix on the account for the audit trail",
    actions: ["Wrote the ticket number and the fix that was made into the account's Description field", "Verified the account's job title was accurate while already in its record"],
    keywords: ["Account Management"],
    group: "Systems Administration",
    bullets: {
      soc: [["a", "Documented"], ["s", "a service-desk fix"], ["t", "on the affected account's record,"], ["r", "so the ticket number and change are there for the next person."]],
      help: [["a", "Recorded"], ["s", "a help-desk ticket number and the fix made"], ["a", "on the user's account Description,"], ["r", "giving the next technician an account-level change history."]],
      sys: [["a", "Logged"], ["s", "a completed fix and its ticket number"], ["a", "on the account record,"], ["r", "leaving an audit trail for future support."]],
    },
  },
  "close-no-password-flag": {
    title: "Corrected a new hire account's password requirement flag",
    actions: ["Found a new hire's account marked Password not required in the HR import", "Cleared the flag and verified the account's password state before it went live", "Reviewed authentication records for unexpected sign-ins instead of assuming the flag proved a blank-password login"],
    keywords: ["Account Security", "Attribute Editor"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Corrected"], ["s", "a new hire account marked Password not required"], ["a", "then verified its password state and reviewed sign-in activity,"], ["r", "without assuming the flag proved a blank-password login."]],
      help: [["a", "Cleared"], ["s", "a new account's Password not required flag"], ["a", "and verified its password state before go-live,"], ["r", "ensuring the account requires a password."]],
      sys: [["a", "Reviewed"], ["s", "a new account's authentication flags"], ["t", "against the HR import,"], ["a", "clearing the password-requirement flag and checking sign-in history,"], ["r", "ensuring password authentication before go-live."]],
    },
  },
  "force-change-no-reset": {
    title: "Required a password change at next sign-in without resetting a working password",
    actions: ["Set a transferred account to require a password change at next sign-in as standing onboarding policy, with no complaint on file", "Left the account's current password untouched, since it was neither forgotten nor compromised"],
    keywords: ["Account Management", "Troubleshooting"],
    group: "Identity and Access Management (IAM)",
    bullets: {
      soc: [["a", "Enforced"], ["s", "a password change at next sign-in"], ["t", "on a transferred account, as routine onboarding policy,"], ["r", "without resetting a password that was still working."]],
      help: [["a", "Required"], ["s", "a new password at next sign-in"], ["t", "on a transferred account,"], ["r", "preserving the current password until the user changes it."]],
      sys: [["a", "Applied"], ["s", "a forced password change at next logon"], ["t", "to a transferred account,"], ["a", "leaving its current password in place,"], ["r", "avoiding an unnecessary reset while enforcing the next change."]],
    },
  },
};

/** Ticket Queue tickets whose change the lab confirms, and the job each proves. */
export const PROOF_TICKETS: Record<string, { job: string; label: string }> = {
  "tq-01": { job: "group-access", label: "Service ticket INC-1041" },
  "tq-02": { job: "enable-account", label: "Service ticket INC-1042" },
  "tq-03": { job: "create-user", label: "Service ticket INC-1043" },
  "tq-04": { job: "service-account", label: "Service ticket INC-1044" },
  "tq-05": { job: "fix-ou", label: "Service ticket INC-1045" },
  "tq-11": { job: "offboard", label: "Service ticket INC-1047" },
  "tq-13": { job: "password-hygiene", label: "Service ticket INC-1049" },
  "tq-15": { job: "group-type", label: "Service ticket INC-1051" },
  "tq-16": { job: "dns-fix", label: "Service ticket INC-1052" },
  "tq-17": { job: "firewall-rule", label: "Service ticket INC-1053" },
  "tq-18": { job: "gpo-scope", label: "Service ticket INC-1054" },
  "tq-19": { job: "quarantine-file", label: "Service ticket INC-1055" },
  "zt-02": { job: "firewall-rule", label: "Service ticket INC-1067" },
  "cp-04": { job: "firewall-rule", label: "Service ticket INC-1069" },
  "tq-20": { job: "dns-fix", label: "Service ticket INC-1056" },
  "tq-21": { job: "lockout-policy", label: "Service ticket INC-1059" },
  "tq-22": { job: "enable-auditing", label: "Service ticket INC-1060" },
  "tq-23": { job: "log-retention", label: "Service ticket INC-1061" },
  "tq-24": { job: "admin-password-policy", label: "Service ticket INC-1062" },
  "tq-25": { job: "stale-objects", label: "Service ticket INC-1063" },
  "w2-02": { job: "verify-build-integrity", label: "Service ticket INC-1058" },
  "w4-03": { job: "access-audit", label: "Service ticket INC-1071" },
  "w3-04": { job: "contain-wire-credential", label: "Incident ticket INC-1057" },
  "sl-03": { job: "enable-account", label: "Service ticket INC-1072" },
  "pi-02": { job: "firewall-rule", label: "Service ticket INC-1075" },
  "ao-02": { job: "quarantine-file", label: "Service ticket INC-1076" },
  "od-05": { job: "firewall-rule", label: "Service ticket INC-1077" },
  "od-07": { job: "quarantine-file", label: "Service ticket INC-1078" },
  "rk-03": { job: "reduce-kerberoast-exposure", label: "Service ticket INC-1079" },
  "rk-05": { job: "enable-auditing", label: "Service ticket INC-1080" },
  "la2-04": { job: "enable-script-block-logging", label: "Lab: Turn On Script Logging" },
  "tq-12": { job: "server-admin-request", label: "Service ticket INC-1048" },
  "tq-14": { job: "computer-ou", label: "Service ticket INC-1050" },
  "cd-07": { job: "scoped-access-group", label: "Client data review" },
  "w2-04": { job: "force-password-reset", label: "Service ticket INC-1058" },
  "w4-01": { job: "retire-shared-login", label: "Service ticket INC-1093" },
  "w4-04": { job: "remove-temp-admin", label: "Service ticket INC-1093" },
  "dk-02": { job: "new-hire-password-reset", label: "Service ticket INC-1094" },
  "dk-07": { job: "new-hire-password-reset", label: "Service ticket INC-1094" },
  "dk-04": { job: "onboard-correct-department", label: "Service ticket INC-1094" },
  "dk-05": { job: "onboard-correct-department", label: "Service ticket INC-1094" },
  "dk-10": { job: "onboard-correct-department", label: "Service ticket INC-1094" },
  "dk-06": { job: "document-ticket", label: "Service ticket INC-1094" },
  "dk-11": { job: "onboard-correct-department", label: "Service ticket INC-1095" },
  "dk-12": { job: "onboard-correct-department", label: "Service ticket INC-1095" },
  "dk-13": { job: "close-no-password-flag", label: "Service ticket INC-1095" },
  "dk-14": { job: "onboard-correct-department", label: "Service ticket INC-1095" },
  "dk-15": { job: "force-change-no-reset", label: "Service ticket INC-1095" },
  "dk-20": { job: "onboard-correct-department", label: "Service ticket INC-1095" },
  "w1-06": { job: "offboard", label: "Service ticket INC-1081" },
  "w1-07": { job: "enable-account", label: "Service ticket INC-1082" },
  "w1-09": { job: "password-hygiene", label: "Service ticket INC-1083" },
  "w2-07": { job: "decommission-vendor-account", label: "Service ticket INC-1084" },
  "w2-08": { job: "password-hygiene", label: "Service ticket INC-1085" },
  "w4-07": { job: "service-account", label: "Service ticket INC-1086" },
  "w4-08": { job: "stale-objects", label: "Service ticket INC-1087" },
  "w4-09": { job: "password-hygiene", label: "Service ticket INC-1088" },
};

/** Portfolio jobs a live Shift can prove, mapped from the incident that proves each.
 *  A task with a Shift path is locked until the student resolves it in a Shift. */
export const SHIFT_JOB: Record<string, string> = {
  "lockout-ticket": "enable-account",
  "wrong-disable": "enable-account",
  "pwd-expired": "enable-account",
  "access-request": "group-access",
  "wrong-ou": "fix-ou",
  "dept-transfer": "fix-ou",
  offboarding: "offboard",
  "never-expires": "password-hygiene",
  "rogue-admin": "least-privilege",
  "domain-admins": "least-privilege",
  "server-admins": "least-privilege",
};
const SHIFT_JOBS = new Set(Object.values(SHIFT_JOB));

export type OpenTask = { job: string; bullets: Record<Track, StarPart[]>; where: string; href: string; locked: boolean };

/** Where a ticket lives, or null when the student cannot open it yet. */
export type TicketPlace = { href: string; where: string };

/**
 * Tasks the portfolio can show that the student has not done yet, and where to
 * do each one. A task a Shift can prove is locked: it only joins the portfolio
 * once resolved in a Shift.
 *
 * A ticket or a shift only. Every other job used to be offered as a daily
 * drill, which filled this list with seven rows telling a student to go and
 * answer a quiz question. A drill is not portfolio work: there is no ticket to
 * point an employer at and nothing to photograph, because nothing has been
 * done yet. Those jobs still join the portfolio the moment the lab confirms
 * the change, so nothing is lost but the suggestion.
 */
export function openTasks(done: string[], place: (ticketId: string, label: string) => TicketPlace | null): OpenTask[] {
  const have = new Set(done);
  // The first ticket for each job the student can open, in PROOF_TICKETS order.
  const ticketFor = new Map<string, TicketPlace>();
  for (const [id, t] of Object.entries(PROOF_TICKETS)) {
    if (ticketFor.has(t.job)) continue;
    const p = place(id, t.label);
    if (p) ticketFor.set(t.job, p);
  }
  return Object.entries(CATALOG)
    .filter(([job]) => !have.has(job))
    .flatMap(([job, e]) => {
      if (SHIFT_JOBS.has(job)) {
        return [{ job, bullets: e.bullets, where: "Live shift", href: "/range/shift", locked: true }];
      }
      const t = ticketFor.get(job);
      if (!t) return [];
      return [{ job, bullets: e.bullets, where: t.where, href: t.href, locked: false }];
    })
    .sort((a, b) => Number(a.locked) - Number(b.locked));
}

export type WorkItem = {
  job: string;
  title: string;
  actions: string[];
  /** YYYY-MM-DD the lab confirmed it. */
  date: string;
  /** Where it was done: a ticket, a daily drill, or the weekly CTF. */
  from: string;
  /** Range confirmed it by asking the lab directly, not only from the lab's own report. */
  verified: boolean;
  keywords: string[];
  bullets: Record<Track, StarPart[]>;
  group: ProofGroup;
};

/** The order the Resume bullets section groups its items in, matching the Skills section. */
export const PROOF_GROUP_ORDER: ProofGroup[] = [
  "Identity and Access Management (IAM)",
  "Systems Administration",
  "Security Monitoring",
  "Incident Response",
  "Networking and Infrastructure",
  "Data Integrity and Cryptography",
];

/** Every confirmed lab task, one per job, newest first. */
export function buildWorkItems(results: Results, drills: DrillEntry[]): WorkItem[] {
  const found = new Map<string, { date: string; from: string; verified: boolean }>();
  const note = (job: string, date: string, from: string, verified = false) => {
    if (!CATALOG[job]) return;
    const had = found.get(job);
    // Verified once is verified: a later, unverified repeat does not undo it.
    if (!had || date > had.date) found.set(job, { date, from, verified: verified || Boolean(had?.verified) });
    else if (verified && !had.verified) had.verified = true;
  };
  for (const [id, t] of Object.entries(PROOF_TICKETS)) {
    const r = results[id];
    if (r?.labOk) note(t.job, (r.at ?? "").slice(0, 10), t.label, r.labVerified === true);
  }
  for (const entry of drills) {
    for (const d of entry.detail ?? []) {
      // A confirmed lab change (daily/ctf) or a shift incident the student resolved.
      if ((d.k === "change" || entry.mode === "shift") && d.c === 1 && d.j) {
        note(d.j, entry.day, entry.mode === "shift" ? "Live shift" : entry.mode === "ctf" ? "Weekly CTF" : "Daily drill", d.v === 1);
      }
    }
  }
  return [...found.entries()]
    .map(([job, f]) => ({ job, ...CATALOG[job], date: f.date, from: f.from, verified: f.verified }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Skills as the keywords job postings use, grouped like a resume Skills section. */
/** Skills a passed browser lab shows. Each lab confirms the work: the hash must match, the decode must be right. */
const LAB_PASS_SKILLS: Record<LabPassId, string[]> = {
  // Not a lab, just the Ready-level marker (see READY_BADGE_ID) -- it shows no skill of its own.
  "readiness-badge-ready": [],
};

/**
 * Phase 2's hands-on labs (soc-mindset, Malware, Log Analysis Fundamentals,
 * Write a Detection) each name one real tool, not a generic "did a CTF"
 * signal the way `didCtf` below does. Most are read-only or a transient
 * event, so there is nothing a server-side pull could confirm after the
 * fact, and they can't earn a Verified Work bullet the way a Ticket Queue
 * change does. They can still earn their place in the Skills list the
 * moment the student actually solves the mission, the same low bar `didCtf`
 * already uses below. Turn On Script Logging is a real exception: it is a
 * registry change the lab can and does verify, so it earns a full
 * Verified Work entry through PROOF_TICKETS/CATALOG instead and is left
 * out of this list to avoid tagging the same skill twice.
 */
const MISSION_SKILL_TAGS: { id: string; bucket: "monitoring" | "network" | "response"; label: string }[] = [
  { id: "w1-05", bucket: "response", label: "Risk Assessment and Triage" },
  { id: "w1-02", bucket: "response", label: "File Integrity Verification" },
  { id: "bt-03", bucket: "response", label: "Access Baseline Remediation" },
  { id: "th-01", bucket: "response", label: "Fine-Grained Password Policy" },
  // mw2-02 renamed to la2-10 2026-12-18 (Malware week removed; its
  // process-tree challenge moved into Log Analysis Fundamentals). mw2-04
  // earned the "Windows Defender / EDR" tag on the EICAR/signature
  // challenge, which was removed with the week and has no replacement.
  { id: "la2-10", bucket: "monitoring", label: "Sysmon" },
  { id: "la2-02", bucket: "monitoring", label: "Cross-Host Log Correlation" },
  { id: "w3-01", bucket: "network", label: "Scheduled Job Discovery" },
  { id: "w3-02", bucket: "network", label: "Nmap" },
  { id: "w3-03", bucket: "network", label: "Wireshark" },
  { id: "w3-05", bucket: "network", label: "Secure Protocol Selection" },
  { id: "w2-01", bucket: "response", label: "CyberChef" },
  { id: "w4-06", bucket: "monitoring", label: "Windows Security Event Logs" },
  { id: "sm2-04", bucket: "network", label: "Windows Firewall" },
  { id: "w4-04", bucket: "response", label: "Privileged Access Review" },
  { id: "w4-05", bucket: "network", label: "Broken Access Control (OWASP)" },
  { id: "sm2-02", bucket: "monitoring", label: "5 W's Incident Documentation" },
  { id: "la2-04", bucket: "monitoring", label: "PowerShell Script Block Logging" },
  { id: "nm-02", bucket: "network", label: "Network Baselining" },
  { id: "tr-08", bucket: "monitoring", label: "KQL Detection Writing (TRACE)" },
];

export function buildSkills(items: WorkItem[], hasLab: boolean, didCtf: boolean, results: Results = {}): { group: string; items: string[] }[] {
  const identity = new Set<string>();
  const systems = new Set<string>();
  const integrity = new Set<string>();
  const monitoring = new Set<string>();
  const network = new Set<string>();
  const response = new Set<string>();
  if (hasLab || items.length) systems.add("Active Directory");
  for (const it of items) {
    for (const k of it.keywords) {
      if (/audit|event|log/i.test(k)) monitoring.add(k);
      else if (/dns|network|firewall|attack surface/i.test(k)) network.add(k);
      else if (/malware|incident/i.test(k)) response.add(k);
      else if (/hash|integrity|supply chain|crypt|checksum|encrypt/i.test(k)) integrity.add(k);
      else if (/active directory|group policy|gpo|organizational unit|powershell/i.test(k)) systems.add(k);
      else identity.add(k);
    }
  }
  if (didCtf) {
    monitoring.add("Windows Event Logs");
    monitoring.add("Event Viewer");
    monitoring.add("Log Analysis");
  }
  for (const tag of MISSION_SKILL_TAGS) {
    if (!results[tag.id]?.solved) continue;
    if (tag.bucket === "monitoring") monitoring.add(tag.label);
    else if (tag.bucket === "network") network.add(tag.label);
    else response.add(tag.label);
  }
  const groups = [
    { group: "Identity and Access Management (IAM)", items: [...identity] },
    { group: "Systems Administration", items: [...new Set([...systems, ...(hasLab ? ["PowerShell"] : [])])] },
    { group: "Data Integrity and Cryptography", items: [...integrity] },
    { group: "Security Monitoring", items: [...monitoring] },
    { group: "Networking and Infrastructure", items: [...network] },
    { group: "Incident Response", items: [...response] },
    { group: "Security Analysis", items: (Object.keys(LAB_PASS_SKILLS) as LabPassId[]).filter((id) => results[id]?.solved).flatMap((id) => LAB_PASS_SKILLS[id]) },
  ];
  return groups.filter((g) => g.items.length);
}

export const SHOTS_PER_ITEM = 5;

/** How many screenshot-enabled work items a student can star as their top picks. */
export const SHOTS_FEATURED_MAX = 5;

/** A certification the student adds beyond the ones Goals tracks. */
export type ExtraCert = { name: string; status: "earned" | "booked" | "studying"; date?: string };

export const CERT_STATUS_LABEL: Record<ExtraCert["status"], string> = { earned: "Certified", booked: "Exam booked", studying: "Studying now" };

/** Common entry-level certifications, offered as suggestions. */
export const CERT_SUGGESTIONS = [
  "CompTIA A+",
  "CompTIA Network+",
  "CompTIA Linux+",
  "CompTIA PenTest+",
  "ISC2 Certified in Cybersecurity (CC)",
  "Google Cybersecurity Certificate",
  "Cisco CCNA",
  "Cisco CyberOps Associate",
  "Microsoft SC-900",
  "Microsoft AZ-900",
  "Microsoft SC-200",
  "Splunk Core Certified User",
  "ITIL 4 Foundation",
];

/** "Certified · Mar 2026", "Exam booked Nov 18" or "Studying now". */
export function certStatusText(c: ExtraCert): string {
  if (!c.date) return CERT_STATUS_LABEL[c.status];
  const d = new Date(`${c.date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return CERT_STATUS_LABEL[c.status];
  if (c.status === "earned") return `Certified · ${d.toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
  if (c.status === "booked") return `Exam booked ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  return CERT_STATUS_LABEL[c.status];
}

/** When the student can start, as employers see it. */
export const AVAILABILITY = ["Available now", "Available in 2 weeks", "Available in a month", "Available after graduation"] as const;
/** Self-reported work eligibility. Hidden unless the student picks one. */
export const WORK_AUTH = ["US citizen", "Authorized to work in the US", "Will need visa sponsorship"] as const;
export const CLEARANCE = ["Willing to obtain a clearance", "Active Public Trust", "Active Secret clearance", "Active Top Secret clearance"] as const;

/** A job the Proof Profile can show. */
export const isProofJob = (job: unknown): job is string => typeof job === "string" && job in CATALOG;

/** Asks the Academy to offer an optional screenshot for a task the lab just confirmed. */
export const PROOF_PROMPT_EVENT = "academy:proof-prompt";
export function askForProofShot(job: string, from: string) {
  if (typeof window === "undefined" || !isProofJob(job)) return;
  window.dispatchEvent(new CustomEvent(PROOF_PROMPT_EVENT, { detail: { job, from } }));
}
