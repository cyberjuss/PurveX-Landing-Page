// The SOC Analyst Starter Checklist — the 15 Windows Security event IDs every
// analyst should know on day one. Single source of truth, shared by the public
// resource page and the welcome email the lead magnet sends.

export type ChecklistRow = { id: string; name: string; why: string };

export const CHECKLIST_TITLE = "The SOC Analyst Starter Checklist";
export const CHECKLIST_LEAD =
  "The 15 Windows Security event IDs every analyst should recognize on day one — what each one means and why it matters.";

export const CHECKLIST_EVENTS: ChecklistRow[] = [
  { id: "4624", name: "Successful logon", why: "The baseline of who got in. Logon Type tells you how (2 interactive, 3 network, 10 RDP)." },
  { id: "4625", name: "Failed logon", why: "A burst of these on one account is a brute-force or password-spray attempt." },
  { id: "4634 / 4647", name: "Logoff", why: "Pairs with 4624 to measure session length and spot sessions that never end." },
  { id: "4648", name: "Logon with explicit credentials", why: "Someone used runas or passed different creds. Common in lateral movement." },
  { id: "4672", name: "Special privileges assigned", why: "An admin-level logon. Nobody is normally told when privileged rights are used." },
  { id: "4688", name: "Process creation", why: "What actually ran, with the command line. The single most useful hunting event." },
  { id: "4720", name: "User account created", why: "A new account you did not expect is a classic persistence move." },
  { id: "4722 / 4725", name: "Account enabled / disabled", why: "A dormant account suddenly enabled, or a disabled one flipped back on, is worth a look." },
  { id: "4728 / 4732 / 4756", name: "Member added to a security group", why: "Adding someone to Domain Admins or a privileged group with no ticket is a red flag." },
  { id: "4740", name: "Account locked out", why: "Points back to the source of the failed logons that triggered it." },
  { id: "4768 / 4769", name: "Kerberos ticket requested", why: "A spike in 4769 for many services from one host can signal Kerberoasting." },
  { id: "4771", name: "Kerberos pre-authentication failed", why: "The Kerberos equivalent of a failed logon, useful when NTLM is off." },
  { id: "4776", name: "NTLM authentication", why: "Legacy auth that attackers fall back to. Watch for it where you expect Kerberos." },
  { id: "4697 / 7045", name: "Service installed", why: "A new service is a common way malware survives a reboot." },
  { id: "1102", name: "Audit log cleared", why: "Someone wiped the Security log. Almost never legitimate — investigate immediately." },
];
