import "server-only";
import { ANTHROPIC_MESSAGES_URL, COACH_SONNET_MODEL } from "@/lib/academy-models";
import { FLAG_IDS, type CaseRunRecord, type FlagId } from "@/lib/soc-case-record";

// Build-a-detection's sibling: the incident write-up. After the hunt and
// triage, the analyst has a set of findings. This drafts the report FROM those
// findings -- the real SOC workflow, where AI writes a first pass and the
// analyst verifies and owns the final. It never invents facts: anything the
// student did not determine is marked "to confirm" rather than filled in, so a
// student cannot launder a blank into a finished-looking report.
//
// The prompt carries only this student's own case: the confirmed facts from the
// record their own lab plant wrote, and the findings they captured. No other
// student's data, no secrets, no answer key beyond what the student already
// established by the time they reach the report step.

const REPORT_MAX_TOKENS = 1400;
const FINDING_MAX = 400;

export type ReportFindings = Partial<Record<FlagId, string>>;

const REPORT_SYSTEM = `You are a senior SOC analyst drafting an incident report from a junior analyst's findings, for the next analyst to act on.

Write in five short sections, each a heading on its own line: Summary, Timeline, Indicators, Assessment, Recommendation.

Rules:
- Use only the findings and confirmed facts given. Never invent a value, a time, a hostname or an indicator.
- Where a finding is missing or blank, write "to confirm" in its place. Do not guess it.
- Plain, factual, specific. No marketing words, no filler, no motivational lines. Do not open a sentence with "You" or "Because".
- Keep it tight: a working analyst reads this in under a minute.
- This is a draft for the analyst to verify and sign off, not a final record. Do not claim certainty the findings do not support.`;

function findingsBlock(record: CaseRunRecord, findings: ReportFindings): string {
  const lines = FLAG_IDS.map((id) => {
    const v = (findings[id] ?? "").toString().trim().slice(0, FINDING_MAX);
    return `${id}: ${v || "(not determined)"}`;
  });
  return lines.join("\n");
}

/** Draft an incident report from the student's findings and their lab's
 *  confirmed facts. Returns the draft text for the student to edit and sign. */
export async function draftIncidentReport(params: {
  apiKey: string;
  record: CaseRunRecord;
  findings: ReportFindings;
  decision?: string;
}): Promise<{ text: string; model: string }> {
  const { apiKey, record, findings } = params;
  const decision = (params.decision ?? "").toString().trim().slice(0, 40);

  const facts = [
    `Week ${record.week} case on the analyst's own lab.`,
    `Host: ${record.host}.`,
    `Account involved: ${record.actor}.`,
    `Technique: ${record.tactic} (${record.tacticId}).`,
    `Activity began around ${record.burstStart} UTC.`,
    decision ? `Analyst's disposition: ${decision}.` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const user = `Confirmed facts from the lab:\n${facts}\n\nThe analyst's findings (f1-f10, in the console's order):\n${findingsBlock(record, findings)}\n\nDraft the incident report from these. Mark anything not determined as "to confirm".`;

  const res = await fetch(ANTHROPIC_MESSAGES_URL, {
    method: "POST",
    signal: AbortSignal.timeout(30_000),
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: COACH_SONNET_MODEL,
      max_tokens: REPORT_MAX_TOKENS,
      system: REPORT_SYSTEM,
      messages: [{ role: "user", content: user }],
    }),
  });
  const body = (await res.json()) as { error?: { message?: string }; content?: { type: string; text?: string }[] };
  if (!res.ok) throw new Error(body.error?.message || `Report draft failed (${res.status})`);
  const text = (body.content ?? [])
    .filter((b) => b.type === "text" && b.text)
    .map((b) => b.text)
    .join("\n")
    .trim();
  return { text, model: COACH_SONNET_MODEL };
}
