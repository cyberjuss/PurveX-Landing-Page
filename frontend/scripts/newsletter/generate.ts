/**
 * PurveX newsletter draft generator — "The Shift."
 *
 * Drafts one monthly issue from a topic on the ladder (topics.ts), grounded in
 * the academy's own voice guide so it reads like PurveX teaching, not a generic
 * AI roundup. Writes a Markdown draft to scripts/newsletter/drafts/ for a human
 * to edit before anything is ever sent.
 *
 *   ANTHROPIC_API_KEY=... npm run newsletter:draft            # next unwritten topic
 *   ANTHROPIC_API_KEY=... npm run newsletter:draft -- 2       # issue #2 by number
 *   ANTHROPIC_API_KEY=... npm run newsletter:draft -- triage-a-brute-force
 *
 * Model: NEWSLETTER_MODEL (default claude-sonnet-5-5; set claude-opus-4-8 for the
 * highest quality). Nothing here sends email — that is a separate, reviewed step.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOPICS, type Topic } from "./topics.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const DRAFTS = join(HERE, "drafts");
const STYLE_GUIDE = join(HERE, "..", "..", "src", "content", "academy", "CONTENT_STYLE_GUIDE.md");

const MODEL = process.env.NEWSLETTER_MODEL || "claude-sonnet-5-5";
const ANTHROPIC_MESSAGES_URL = "https://api.anthropic.com/v1/messages";

function pickTopic(arg: string | undefined): Topic {
  if (arg) {
    const byNum = TOPICS.find((t) => String(t.n) === arg);
    const bySlug = TOPICS.find((t) => t.slug === arg);
    const found = byNum || bySlug;
    if (!found) {
      console.error(`No topic matches "${arg}". Known: ${TOPICS.map((t) => `${t.n}:${t.slug}`).join(", ")}`);
      process.exit(1);
    }
    return found;
  }
  // Default: the first topic that doesn't already have a draft on disk.
  const next = TOPICS.find((t) => !existsSync(join(DRAFTS, `${String(t.n).padStart(2, "0")}-${t.slug}.md`)));
  if (!next) {
    console.error("Every topic already has a draft. Pass a number or slug to regenerate one.");
    process.exit(1);
  }
  return next;
}

const SYSTEM = `You are the writer of "The Shift," PurveX's monthly newsletter for people training to become SOC (Security Operations Center) analysts.

PurveX is a cybersecurity academy. Students get their own live Active Directory lab, work real investigations ("cases") pulled from real Windows Security logs, harden real configurations that an automated check reads against their live domain, and build a portfolio employers can watch. "The Desk" is the portal feature that serves a fresh case to work.

WHAT THIS NEWSLETTER IS
- It TEACHES one skill per issue, in full, the way a senior analyst would teach a junior sitting next to them. The reader should be able to DO the thing after reading, not just know it exists.
- It is PurveX's own teaching, in first person plural ("we"), talking straight to the reader ("you"). It is NOT a link roundup, a "5 resources" list, or a news digest. Never link out to other people's articles or tools as the point of the issue.
- Every issue ends by pointing the reader at the portal to do the skill for real — a natural handoff, not an ad. Earn the call to action by making the lesson genuinely useful first.

VOICE (follow the attached style guide exactly)
- It flows: each sentence picks up where the last left off. Ordinary-length complete sentences, not stacks of fragments and not run-ons.
- It talks to a person: use "you" and "we," answer the question the reader is about to ask, and name the part people get wrong before they get it wrong.
- It sounds like an instructor: set up what you're about to do, walk through it, say what it showed. Plain words over impressive ones. Explain every term in plain English the first time it appears. No fluff — every sentence teaches, connects, or tells the reader what to do.

HARD RULES
- Use only facts you are confident are true about Windows, Active Directory, and SOC work. Do NOT invent statistics, product metrics, student numbers, or outcomes. If you don't know a number, don't use one.
- Keep it to roughly 450–650 words of body. Long enough to actually teach the skill; short enough to read on a commute.
- One concrete worked example, drawn from the scenario you're given. Show the reader what to look at and what it means.
- No emojis. No corporate filler ("in today's fast-paced threat landscape"). No fake urgency.

OUTPUT FORMAT — return ONLY this, nothing before or after:

---
subject: <a specific, curiosity-driven subject line, under 60 chars, no clickbait>
preview: <one-line preview text under 90 chars that complements the subject>
---

# <issue headline>

<body in Markdown: a short hook on why this matters on the job, then the teaching with one worked example, then the part people get wrong, then a clear "do it for real" handoff to the portal feature named in the brief. Use short section subheadings (##) where they help. End with a single-sentence sign-off in PurveX's voice.>`;

function userBrief(t: Topic): string {
  return `Write issue #${t.n} of The Shift.

Working title: ${t.title}
Skill the reader should be able to do afterward: ${t.objective}
Teach it through this concrete scenario: ${t.scenario}
Name this common mistake before they make it: ${t.pitfall}
End with a handoff to this portal feature: ${t.portalCta}

Teach the skill in full. Make the call to action feel earned.`;
}

async function generate(t: Topic, apiKey: string, styleGuide: string): Promise<string> {
  const res = await fetch(ANTHROPIC_MESSAGES_URL, {
    method: "POST",
    signal: AbortSignal.timeout(120_000),
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2400,
      system: [
        { type: "text", text: SYSTEM },
        { type: "text", text: `=== PurveX Academy style guide (follow this voice) ===\n\n${styleGuide}` },
      ],
      messages: [{ role: "user", content: userBrief(t) }],
    }),
  });
  if (!res.ok) {
    throw new Error(`Anthropic request failed: ${res.status} ${await res.text().catch(() => "")}`);
  }
  const body = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = (body.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("").trim();
  if (!text) throw new Error("Model returned no text.");
  return text;
}

async function main() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error("Set ANTHROPIC_API_KEY to generate a draft.");
    process.exit(1);
  }
  const topic = pickTopic(process.argv[2]);
  const styleGuide = readFileSync(STYLE_GUIDE, "utf8");

  console.log(`Drafting issue #${topic.n} — ${topic.title}  (model: ${MODEL})`);
  const draft = await generate(topic, apiKey, styleGuide);

  mkdirSync(DRAFTS, { recursive: true });
  const out = join(DRAFTS, `${String(topic.n).padStart(2, "0")}-${topic.slug}.md`);
  writeFileSync(out, draft + "\n", "utf8");
  console.log(`\nWrote draft → ${out}`);
  console.log("Review and edit it before it goes anywhere near a send.\n");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
