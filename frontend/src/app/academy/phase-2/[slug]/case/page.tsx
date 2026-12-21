import { notFound } from "next/navigation";
import { findPhase, findEntry, loadLesson } from "@/lib/academy-content";
import { entriesOf } from "@/lib/academy-entries";
import { stripAnswers } from "@/lib/academy-answers";
import { caseFacts, caseHref, caseTickets, splitCase, tabSlug } from "@/lib/academy-case";
import { challengeAt } from "@/lib/academy-missions";
import { isPhaseLocked } from "@/lib/academy-locks";
import { PhaseLocked } from "@/components/academy/coming-soon";
import { SocCase } from "@/components/academy/soc-case";

// The SOC Center console for a week's case. The week shows the briefing and
// links here; this page shows the same case's tickets in the console.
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
  const raw = loadLesson(section.file);
  if (!raw) notFound();

  const md = stripAnswers(raw);
  const { tickets } = splitCase(md);
  const { ask, incident } = caseFacts(md);
  const caseTitle = section.label.replace(/^Challenge:\s*/, "");
  const tab = tabSlug(caseTitle);
  const weekHref = `/range/${phase.slug}/${entry.slug}#${tab}`;

  // After the last ticket, the next week that has a case, else back to the week.
  const withCases = entriesOf(phase).filter((e) => caseSection(e.slug));
  const nextEntry = withCases[withCases.findIndex((e) => e.slug === entry.slug) + 1];

  return (
    <SocCase
      weekHref={weekHref}
      weekLabel={entry.title}
      caseTitle={caseTitle}
      incident={incident}
      ask={ask}
      tickets={caseTickets(tickets)}
      markdown={tickets}
      challenge={challengeAt(`/range/${phase.slug}/${entry.slug}`, tab)}
      next={nextEntry ? { label: `${nextEntry.title}: case`, href: caseHref(phase.slug, nextEntry.slug) } : null}
    />
  );
}
