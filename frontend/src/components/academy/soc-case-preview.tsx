"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useMounted } from "@/lib/use-mounted";
import { SocMission } from "./soc-mission";

// A week's Open case: the SOC Center case console, in preview on sample data.
// Drawn into the academy root, not the page: the page wrapper animates in with
// a transform, which would trap the full-screen console inside it.
export function SocCasePreview({ weekHref }: { weekHref: string }) {
  const router = useRouter();
  const mounted = useMounted();
  const host = mounted ? document.querySelector<HTMLElement>(".academy-bg") : null;
  if (!host) return null;
  return createPortal(<SocMission preview onExit={() => router.push(weekHref)} />, host);
}
