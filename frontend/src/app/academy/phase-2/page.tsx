import { redirect } from "next/navigation";
import { findPhase, firstAvailableEntry } from "@/lib/academy-content";
import { isPhaseLocked } from "@/lib/academy-locks";
import { PhaseLocked } from "@/components/academy/coming-soon";

// Same as Phase 1: the sidebar already lists every week, so the phase's own
// address lands straight in its first week. While the phase is locked it says
// so and offers to email the student the day it opens.
export default function Phase2Page() {
  const phase = findPhase("phase-2")!;
  if (isPhaseLocked(phase.slug)) return <PhaseLocked phase={phase.slug} />;
  const entry = firstAvailableEntry(phase);
  redirect(entry ? `/range/${phase.slug}/${entry.slug}` : "/range");
}
