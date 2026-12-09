import { Activity, Fingerprint, KeyRound, Network, ServerCog, Siren, Tags, type LucideIcon } from "lucide-react";
import type { ProofGroup } from "@/lib/academy-proof";

/** One icon per Proof Profile group, shared by the Resume Bullets section, the
 *  ATS Skills block and the public profile's Skills list, so the same group
 *  reads the same icon everywhere it appears. */
const PROOF_GROUP_ICON: Record<ProofGroup, LucideIcon> = {
  "Identity and Access Management (IAM)": KeyRound,
  "Systems Administration": ServerCog,
  "Data Integrity and Cryptography": Fingerprint,
  "Security Monitoring": Activity,
  "Networking and Infrastructure": Network,
  "Incident Response": Siren,
};

/** The public page's skills come back as a plain string group name. */
export function groupIcon(group: string): LucideIcon {
  return PROOF_GROUP_ICON[group as ProofGroup] ?? Tags;
}
