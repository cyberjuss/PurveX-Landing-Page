import { redirect } from "next/navigation";
import { findPhase, firstAvailableEntry } from "@/lib/academy-content";
import { isPhaseLocked } from "@/lib/academy-locks";
import { SocCenter } from "@/components/academy/soc-center";

// While Phase 2 is locked (its content is being rebuilt as the SOC Center on
// Microsoft Sentinel), this page is the SOC Center in preview: the mission map,
// with Case 1 playable on sample data and everything else marked as opening
// with Phase 2. Progress, Coach and the rest of the portal still treat the
// phase as locked. Once it opens, the page lands in the first week as before.
export default function Phase2Page() {
  const phase = findPhase("phase-2")!;
  if (isPhaseLocked(phase.slug)) return <SocCenter preview />;
  const entry = firstAvailableEntry(phase);
  redirect(entry ? `/range/${phase.slug}/${entry.slug}` : "/range");
}
