import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SocMission } from "@/components/academy/soc-mission";

// Design preview of the Phase 2 SOC mission console on demo data.
// Development only: production builds answer 404.
export const metadata: Metadata = { title: "SOC mission preview", robots: { index: false, follow: false } };

export default function SocMissionPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return <SocMission demo />;
}
