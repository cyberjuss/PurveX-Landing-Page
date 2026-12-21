"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Radar } from "lucide-react";
import { Markdown } from "@/lib/markdown";
import { loadResults } from "@/lib/academy-score";
import { RESULTS_CHANGED_EVENT, RESULTS_UPDATED_EVENT } from "@/lib/academy-client";
import { useHostedLab } from "./hosted-lab-button";

// A Phase 2 case as the week shows it: the briefing, then Open case, which
// takes the student into the SOC console for the tickets. A hosted lab starts
// on the way in, the same as the briefing's button did before.
export function CaseBriefing({ brief, href, ticketIds }: { brief: string; href: string; ticketIds: string[] }) {
  const router = useRouter();
  const lab = useHostedLab();
  const [solved, setSolved] = useState(0);

  const key = ticketIds.join(",");
  useEffect(() => {
    const ids = key.split(",");
    const count = () => {
      const r = loadResults();
      setSolved(ids.filter((id) => r[id]?.solved).length);
    };
    count();
    window.addEventListener(RESULTS_CHANGED_EVENT, count);
    window.addEventListener(RESULTS_UPDATED_EVENT, count);
    return () => {
      window.removeEventListener(RESULTS_CHANGED_EVENT, count);
      window.removeEventListener(RESULTS_UPDATED_EVENT, count);
    };
  }, [key]);

  const total = ticketIds.length;
  const label = solved === 0 ? "Open case" : solved === total ? "Review case" : "Continue case";
  const startLab = lab.available && (lab.state === "none" || lab.state === "stopped");

  return (
    <div className="ax-casebrief">
      <Markdown content={brief} />
      <div className="ax-casebrief__go">
        {startLab ? (
          <button
            type="button"
            className="rd-cta rd-cta--primary"
            onClick={() => {
              lab.primary();
              router.push(href);
            }}
          >
            {lab.state === "stopped" ? "Resume lab & open case" : "Start lab & open case"} <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <Link href={href} className="rd-cta rd-cta--primary">
            {label} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
        <span className="ax-casebrief__meta">
          <Radar className="h-3.5 w-3.5" aria-hidden />
          {solved === total && total > 0 ? `Case closed · ${total} of ${total} solved` : `${total} tickets · ${solved} solved · opens in the SOC Center`}
        </span>
      </div>
    </div>
  );
}
