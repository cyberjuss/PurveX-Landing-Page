"use client";

import Link from "next/link";
import { ArrowRight, FolderSearch, Radar } from "lucide-react";
import { Markdown } from "@/lib/markdown";
import { startHostedLabNow } from "./hosted-lab-button";

// On the week page the case is a slim launch card, not a full briefing: the
// kicker, the title and the one-line ask, then Open case. The full briefing
// lives in the SOC Center's Read-the-brief step, so clicking Open case goes
// straight in instead of reading the same brief twice.
function teaser(brief: string): string {
  const askEnd = brief.indexOf("</p>", brief.indexOf('class="ad-brief__ask"'));
  if (!brief.includes('class="ad-brief__ask"') || askEnd < 0) return brief;
  return `${brief.slice(0, askEnd + 4)}\n</div>`;
}

export function CaseBriefing({ brief, href, live = false }: { brief: string; href: string; live?: boolean }) {
  return (
    <div className="ax-casebrief ax-casebrief--card">
      <div className="ax-casebrief__head">
        <span className="ax-casebrief__badge" aria-hidden><FolderSearch className="h-[18px] w-[18px]" /></span>
        <span className="ax-casebrief__label">Case briefing</span>
      </div>
      <Markdown content={teaser(brief)} />
      <div className="ax-casebrief__go">
        <Link
          href={href}
          className="rd-cta rd-cta--primary"
          onClick={live ? () => { startHostedLabNow(); } : undefined}
        >
          Open case <ArrowRight className="h-4 w-4" />
        </Link>
        <span className="ax-casebrief__meta">
          <Radar className="h-3.5 w-3.5" aria-hidden />
          {live ? "Opens in the SOC Center · runs in your lab" : "Opens in the SOC Center · preview on sample data"}
        </span>
      </div>
    </div>
  );
}
