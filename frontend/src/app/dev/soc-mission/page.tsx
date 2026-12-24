import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SocMission } from "@/components/academy/soc-mission";
import { CoachProvider } from "@/components/academy/coach-context";

// Design preview of the Phase 2 SOC mission console on demo data.
// Development only: production builds answer 404.
export const metadata: Metadata = { title: "SOC mission preview", robots: { index: false, follow: false } };

export default function SocMissionPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  // SocMission reads the Coach context, so the preview needs the provider too.
  return (
    <CoachProvider>
      <SocMission demo />
    </CoachProvider>
  );
}
