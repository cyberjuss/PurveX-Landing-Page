"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useMounted } from "@/lib/use-mounted";
import { SocMission } from "./soc-mission";
import { CASE_DEMO, WEEK_CASES } from "./soc-cases";

/** A week's case in the SOC console, on sample data. Weeks without their own case yet play the design sample. */
export function SocCasePreview({ week, weekHref }: { week: string; weekHref: string }) {
  const router = useRouter();
  const mounted = useMounted();
  const host = mounted ? document.querySelector<HTMLElement>(".academy-bg") : null;
  if (!host) return null;
  return createPortal(<SocMission preview caseDef={WEEK_CASES[week] ?? CASE_DEMO} onExit={() => router.push(weekHref)} />, host);
}
