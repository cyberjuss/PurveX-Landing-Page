"use client";

import Link from "next/link";
import { ArrowRight, Radar } from "lucide-react";
import { Markdown } from "@/lib/markdown";

// A Phase 2 case as the week shows it: the briefing, then Open case, which
// takes the student into the SOC Center case console.
export function CaseBriefing({ brief, href }: { brief: string; href: string }) {
  return (
    <div className="ax-casebrief">
      <Markdown content={brief} />
      <div className="ax-casebrief__go">
        <Link href={href} className="rd-cta rd-cta--primary">
          Open case <ArrowRight className="h-4 w-4" />
        </Link>
        <span className="ax-casebrief__meta">
          <Radar className="h-3.5 w-3.5" aria-hidden />
          Opens in the SOC Center · preview on sample data
        </span>
      </div>
    </div>
  );
}
