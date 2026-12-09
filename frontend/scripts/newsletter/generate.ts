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
import { createClient } from "@supabase/supabase-js";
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
- A personal email from PurveX to one person training for a SOC job. It reads like a message from a mentor who has done the work — not a corporate newsletter and not a lecture.
- It still TEACHES one real skill per issue — that is the whole point and the thing that earns trust. But it teaches it inside a story, not as a lesson with headings.
- It is NOT a link roundup, a "5 resources" list, or a news digest. Never link out to other people's articles or tools as the point of the issue. The one link that matters is the handoff into the PurveX portal to do the skill for real.

VOICE — simple and plain above all. Short email, one idea, said clearly:
- Short paragraphs, often a single sentence on its own line, with a blank line between them. Lots of white space.
- Open with a plain HOOK about the reader's situation — one or two lines, no wind-up.
- Teach ONE concrete SOC skill through the scenario you're given: what to look at, what it means. Keep it to the essentials; don't over-explain.
- One call to action: do it for real in the portal. A standout line starting with ">> ".
- Sign off simply, from PurveX (or "— the PurveX desk").
- Plain words only. If a shorter word works, use it. Cut any line that isn't the hook, the teach, or the CTA.

HARD RULES — honest, never manipulative:
- No fake scarcity, no "this expires soon," no "only X spots left," no fake urgency or pressure. The pull comes from being useful and straight with the reader.
- Use only facts you are confident are true about Windows, Active Directory, and SOC work. Do NOT invent statistics, product metrics, student numbers, salaries, or outcomes. If you don't know a number, don't use one.
- No hype adjectives, no emojis, no corporate filler, no clever metaphors. Simple is the goal.
- Keep the body SHORT: roughly 150–250 words. If in doubt, cut.
- The teach must be real and correct. If you're not sure a technical detail is true, leave it out.

OUTPUT FORMAT — return ONLY this, nothing before or after:

---
subject: <a specific, curiosity-driven subject line, under 55 chars, no clickbait, no fake urgency>
preview: <one-line preview text under 90 chars that complements the subject>
---

<body in Markdown, simple and short: a plain hook, the teach with one concrete example, then a ">> " call-to-action line into the portal, then a short sign-off. No section headings — let the short paragraphs and white space carry it.>`;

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
        {
          type: "text",
          // Reference for WHAT PurveX teaches and what's true about the work — NOT a
          // voice model. The newsletter voice is the punchy story-email register in
          // the system prompt; do not copy this guide's long flowing paragraphs.
          text:
            `=== Reference: what PurveX teaches (for technical accuracy only; do NOT copy its prose rhythm) ===\n\n${styleGuide}`,
        },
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

/** Split the `subject:`/`preview:` frontmatter off the Markdown body. */
function parseDraft(raw: string): { subject: string; preview: string; bodyMd: string } {
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!m) return { subject: "", preview: "", bodyMd: raw.trim() };
  const fm = m[1];
  const grab = (k: string) => (fm.match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1] ?? "").trim();
  return { subject: grab("subject"), preview: grab("preview"), bodyMd: m[2].trim() };
}

/** Upsert the draft into Supabase so the review page can see it. Optional. */
async function saveToDb(topic: Topic, raw: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const { subject, preview, bodyMd } = parseDraft(raw);
  const db = createClient(url, key);
  const { error } = await db.from("newsletter_issues").upsert(
    { n: topic.n, slug: topic.slug, subject, preview, body_md: bodyMd, status: "draft", model: MODEL, updated_at: new Date().toISOString() },
    { onConflict: "slug" },
  );
  if (error) {
    console.error(`(Draft saved to disk, but DB upsert failed: ${error.message})`);
    return false;
  }
  return true;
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

  const saved = await saveToDb(topic, draft);
  if (saved) console.log("Saved to the newsletter_issues table — review it at /academy/instructor/newsletter");
  console.log("Review and edit it before it goes anywhere near a send.\n");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
