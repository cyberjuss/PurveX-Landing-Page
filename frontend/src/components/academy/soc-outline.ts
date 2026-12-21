// The SOC Center's outline, for the course rail. The cases themselves (titles,
// icons, teasers) live in soc-center.tsx; the rail needs only the stages, and
// importing the whole console into the rail would pull it into every page.
export const SOC_STAGES = [
  "Reconnaissance",
  "Credential access",
  "Privilege escalation",
  "Lateral movement",
  "Persistence",
  "Exfiltration",
  "Impact",
] as const;

/** The hash on /range/phase-2 that opens a case. */
export const socCaseHash = (n: number) => `case-${n}`;
