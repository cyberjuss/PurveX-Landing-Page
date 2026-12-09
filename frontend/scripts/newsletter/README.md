# The Shift — PurveX newsletter generator

A monthly newsletter for people training to become SOC analysts. One real skill
per issue, taught inside a short personal story-email (think direct-response, not
a lecture), ending in one handoff to the portal where the reader does it for
real. It's a course delivered by email — honest and useful, never a link roundup
and never fake-urgency marketing.

## What's here

- **`topics.ts`** — the curriculum ladder: one issue per SOC skill, fundamentals
  first, each pointing at the portal feature where the reader proves it. Edit
  this to change the plan; add entries to extend it.
- **`generate.ts`** — drafts an issue with Claude, grounded in the academy's own
  voice guide (`src/content/academy/CONTENT_STYLE_GUIDE.md`) so it reads like
  PurveX teaching. Writes Markdown to `drafts/`.
- **`drafts/`** — generated output (git-ignored). Always a human edits a draft
  before it is sent.

## Usage

```bash
# next topic that has no draft yet
ANTHROPIC_API_KEY=sk-... npm run newsletter:draft

# a specific issue, by number or slug
ANTHROPIC_API_KEY=sk-... npm run newsletter:draft -- 2
ANTHROPIC_API_KEY=sk-... npm run newsletter:draft -- triage-a-brute-force
```

Model is `NEWSLETTER_MODEL` (default `claude-sonnet-5-5`; set `claude-opus-4-8`
for the highest quality). Each draft has `subject:` / `preview:` frontmatter and
a Markdown body.

## This is the first slice

The generator proves the hard part — that the content is PurveX's own teaching,
not AI slop. Still to build, in order:

1. **Supabase schema** — `newsletter_issues` (draft → approved → sent) so drafts
   live somewhere reviewable, not just on disk.
2. **Review UI** — a small admin page to edit a draft and mark it approved.
3. **Sender (Resend)** — render the approved issue and send to confirmed
   subscribers, with a real unsubscribe link.
4. **Double opt-in** — confirm subscribers before adding anyone gathered for the
   checklist to a recurring send (required for compliance and deliverability).
5. **Monthly cron** — auto-draft the next topic so a draft is always waiting for
   review. Nothing auto-sends.
