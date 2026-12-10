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

## Built so far

- **Generator** (this folder) — drafts in PurveX's voice, writes Markdown to
  `drafts/`, and upserts the draft into Supabase (`newsletter_issues`) when
  `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set.
- **Schema** — `public.newsletter_issues` (draft → approved → sent). RLS is on
  with no policies, so only the service-role admin API can read it.
- **Review page** — `/academy/instructor/newsletter` (admins only), backed by
  `/academy/api/admin/newsletter`. Edit a draft and mark it approved.

## Delivery (built)

- **Subscribers** — `public.newsletter_subscribers` (double opt-in: pending →
  confirmed → unsubscribed), service-role only. Signup form in the site footer
  (`NewsletterSignup`) → `POST /api/newsletter/subscribe`, which emails a
  confirmation link. `GET /api/newsletter/confirm` and
  `GET/POST /api/newsletter/unsubscribe` handle the rest. Lib:
  `src/lib/newsletter-subscribers.ts`.
- **Sender** — `src/lib/newsletter-send.ts` renders an approved issue to the
  branded email (`src/lib/newsletter-email.ts`: Markdown → inline HTML, a CTA
  button per issue, and a one-click unsubscribe footer) and sends to every
  confirmed subscriber via `src/lib/email.ts`.
- **Review + send** — `/academy/instructor/newsletter` (admins) edits a draft,
  marks it approved, and sends it with one click (or sends nothing).
- **Monthly cron** — `/api/cron/newsletter` (schedule `0 14 1 * *`) ships the
  next approved, unsent issue to confirmed subscribers and emails the admins the
  result. **Nothing is drafted, approved, or sent without a human** — the cron
  only ever sends an issue an admin already approved, and nudges the admins when
  none is queued.

## The monthly rhythm

1. Run `npm run newsletter:draft` to draft the next topic (or batch a few ahead).
2. Review and edit each draft at `/academy/instructor/newsletter`, mark approved.
3. The cron ships the next approved issue on the 1st of the month — or send it
   yourself from the review page any time.

## Still to build (optional)

- **Auto-draft in the cron** — have the monthly cron also draft the next unwritten
  topic so a reviewed draft is always one month ahead.
