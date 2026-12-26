"use client";

import Link from "next/link";
import { ArrowRight, FolderSearch, Radar } from "lucide-react";
import { Markdown } from "@/lib/markdown";
import { startHostedLabNow, suppressLabSetupScreen, useHostedLab } from "./hosted-lab-button";

// Open case on a live week warm-starts the lab here, before the page navigates,
// so the boot is already running by the time the case gate mounts. The gate has
// its own console-styled wait, so suppress the generic full-screen lab takeover
// from the moment of the click through the route change -- otherwise it flashes
// up on this week page first and the student sees two loading screens. The
// suppression is ref-counted: the gate adds its own on mount, so this temporary
// hold can release on a timer once the gate has taken over.
function warmStartLab() {
  suppressLabSetupScreen(true);
  startHostedLabNow();
  window.setTimeout(() => suppressLabSetupScreen(false), 6000);
}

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
  // A live week only runs live for a student who has a lab. On Explore it opens
  // on sample data like every other week, so the marker has to say so rather
  // than promise a lab that is not coming. Until the status is known the week's
  // own answer stands, so the common case never flickers through a wrong label.
  const lab = useHostedLab();
  const onLab = live && (lab.status ? lab.available : true);
  return (
    <div className="ax-casebrief">
      <div className="ax-casebrief__head">
        <span className="ax-casebrief__badge" aria-hidden><FolderSearch className="h-[18px] w-[18px]" /></span>
        <span className="ax-casebrief__label">Case briefing</span>
        <span className="ax-casebrief__status" data-live={onLab || undefined}>
          <span className="ax-casebrief__dot" aria-hidden />
          {onLab ? "Live lab" : "Sample data"}
        </span>
      </div>
      <Markdown content={teaser(brief)} />
      <div className="ax-casebrief__go">
        <Link
          href={href}
          className="rd-cta rd-cta--primary"
          onClick={onLab ? warmStartLab : undefined}
        >
          Open case <ArrowRight className="h-4 w-4" />
        </Link>
        <span className="ax-casebrief__meta">
          <Radar className="h-3.5 w-3.5" aria-hidden />
          {onLab ? "Opens in the SOC Center · runs in your lab" : "Opens in the SOC Center · preview on sample data"}
        </span>
      </div>
    </div>
  );
}
