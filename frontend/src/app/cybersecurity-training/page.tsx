import type { Metadata } from "next";
import { shareImages } from "@/lib/share-image";
import TrainingPage, { type CourseOutline } from "@/components/purvex-landing-page/training-page";
import { phases } from "@/lib/academy-content";
import { entriesOf } from "@/lib/academy-entries";
import { isPhaseLocked } from "@/lib/academy-locks";

const title = "Cybersecurity Training";
const description =
  "Hands-on cybersecurity training on your own company network · real tickets checked by the lab · proof any employer can check";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, ...shareImages.openGraph },
  twitter: { title, description, ...shareImages.twitter },
};

// The syllabus is read from the same content the Academy portal serves, so
// the marketing page cannot drift from the course. Only titles, lesson names,
// and whether a week is open yet cross over; lesson files stay server-side.
const SKIP = new Set(["Overview", "Resources"]);
const PHASE_SUMMARIES: Record<string, string> = {
  "phase-1": "Learn core security concepts, then configure and investigate a real Active Directory environment.",
  "phase-2": "Use logs to spot suspicious activity, investigate alerts, and build detections.",
  "phase-3": "Contain incidents, preserve evidence, and explain what happened and what to do next.",
};

function outline(): CourseOutline {
  return phases.map((p) => ({
    label: p.label,
    title: p.title,
    summary: PHASE_SUMMARIES[p.slug],
    entries: entriesOf(p).map((w) => ({
      title: w.title.replace(" — ", ": "),
      summary: w.summary,
      // A locked phase reads as coming soon here too, even with its lessons written.
      live: w.sections.length > 0 && !isPhaseLocked(p.slug),
      lessons: w.sections.map((s) => s.label.replace(/ — .*$/, "")).filter((l) => !SKIP.has(l)),
    })),
  }));
}

export default function Page() {
  return <TrainingPage outline={outline()} />;
}
