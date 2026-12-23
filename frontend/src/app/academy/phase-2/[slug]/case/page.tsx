import { notFound } from "next/navigation";
import { findPhase, findEntry } from "@/lib/academy-content";
import { entriesOf } from "@/lib/academy-entries";
import { tabSlug } from "@/lib/academy-case";
import { isPhaseLocked } from "@/lib/academy-locks";
import { PhaseLocked } from "@/components/academy/coming-soon";
import { SocCasePreview } from "@/components/academy/soc-case-preview";
import { SocCaseLive } from "@/components/academy/soc-case-live";

// Weeks with a live Case-Week<n>.ps1 plant. Kept here (a server module) so the
// page can branch during render; the client wrapper has the week -> number map.
const LIVE_WEEKS = new Set<string>(["week-1"]);

// A week's Open case: the SOC Center case console, in preview on sample data.
// Every week opens it (the user's call); the week keeps the briefing.
const caseSection = (slug: string) => findEntry("phase-2", slug)?.sections.find((s) => s.label.startsWith("Challenge:"));

export function generateStaticParams() {
  const phase = findPhase("phase-2")!;
  return entriesOf(phase).filter((e) => caseSection(e.slug)).map((e) => ({ slug: e.slug }));
}

export default async function Phase2CasePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const phase = findPhase("phase-2")!;
  const entry = findEntry("phase-2", slug);
  const section = caseSection(slug);
  if (!entry || !section) notFound();
  if (isPhaseLocked(phase.slug)) return <PhaseLocked phase={phase.slug} />;
  const tab = tabSlug(section.label.replace(/^Challenge:\s*/, ""));
  const weekHref = `/range/${phase.slug}/${entry.slug}#${tab}`;
  // A week with a live Case-Week<n>.ps1 plant runs on the student's real lab and
  // grades the hunt against it; the rest stay on the preview sample data.
  if (LIVE_WEEKS.has(entry.slug)) return <SocCaseLive week={entry.slug} weekHref={weekHref} />;
  return <SocCasePreview week={entry.slug} weekHref={weekHref} />;
}
