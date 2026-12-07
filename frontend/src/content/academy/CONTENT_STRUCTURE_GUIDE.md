# Academy Content Structure Template

Companion to `CONTENT_STYLE_GUIDE.md` (voice) and `CONTENT_EDITING_GUIDE.md`.
This one is about **shape**: how a topic page is laid out and what each part is
for. Not rendered on the site.

## What the content is for

PurveX content is **not a course**. It is three things, in this order of
importance:

1. **A reference** — the thing a student comes back to mid-task to look something
   up (an event ID, where an object lives, what "normal" looks like).
2. **A starting-off point** — a short on-ramp that orients them before the
   hands-on, not a lecture to sit through.
3. **A bridge** — it ties the new skill to what they already know, and ends by
   putting them into the lab.

So every topic page earns its place by getting the student *out of the reading
and into the hands-on faster*, and by being worth reopening later. A page that
reads like a chapter has failed its job.

## The seven slots

Every topic page is built from these, in order. Skip a slot only when the topic
genuinely has nothing for it; never pad one to fill space. Slots map to the
markdown you already write (`###` headings become slides; `check` / `predict`
are the existing interactive blocks; `refcard` is the reference-card block).

```
### <Topic> — Overview            (the on-ramp slide)

1. ANCHOR — what they already know
   One or two lines tying this to something they have already done: a help-desk
   task, an everyday action, an earlier week. This is the "bridge to what they
   know". It opens the page by meeting them where they are.
   > You have reset a password before. A service account is the same idea, for
   > a program instead of a person.

2. THE IDEA, PLAINLY
   Two to four sentences. Define the term the first time it appears, in plain
   English, then use it consistently. Enough to recognise the thing — not a
   full treatment. Teaching goes in the hint and the Coach, not here.

### <Concept> at PurveX            (one slide per concept)

3. WHAT IT LOOKS LIKE HERE
   The concept as it appears in THIS lab: the real object, console, event ID,
   command, screen. Concrete names from PurveX Financial every time
   (svc-backup-job, OU=ServiceAccounts, 4740), never a generic example.

4. REFERENCE CARD                  (the `refcard` block — see below)
   The scannable thing they come back to. Terse on purpose: reference material
   is exempt from the flowing-prose rule.

5. QUICK CHECK                     (one `check` or `predict`)
   Applies the idea to a situation ("this account has X — problem or not?"),
   never "define X". Every wrong option says why it is wrong.

### Take it to the lab             (the bridge — the whole point)

6. NOW DO IT
   One line naming the exact challenge or ticket and the job it proves, linked.
   > Next: Ticket Queue, "The Backup Account" (INC-1044) — set a real service
   > account and the lab confirms the approved run window.

7. IF YOU GET STUCK
   Name the help ladder, matched to the student's Preferred-help setting:
   a hint, then a worked example, then the steps. Coach runs this live; the
   page just points at it.
```

## The reference card (`.pv-ref`)

The reference card is the one decoration-free, scannable block the format
allows — it is a spec, not an analogy box or a colour-strip callout (those stay
banned). Author it as a small HTML block (the deck and the challenges both
render raw HTML); a `<dl>` of label/value rows with a term on top.

```html
<div class="pv-ref">
<p class="pv-ref__term">Service account</p>
<dl>
<dt>Is</dt><dd>An AD account a program signs in with, not a person</dd>
<dt>Lives in</dt><dd><code>OU=ServiceAccounts</code></dd>
<dt>Normal</dt><dd>Password-never-expires set, with a documented run window</dd>
<dt>Not normal</dt><dd>In a staff group · no owner · interactive logons</dd>
<dt>Check</dt><dd><code>Get-ADUser svc-x -Properties PasswordNeverExpires, Description</code></dd>
</dl>
</div>
```

Rules for a reference card:
- `Is`, `Lives in`, `Normal`, `Not normal`, `Check` are the common rows, but any
  short `<dt>` label works. Put commands and object names in `<code>` exactly as
  typed.
- Keep each `<dd>` to one line a student can scan. Split alternatives with ` · `.
- Every value must be a fact from this environment. No invented objects.
- One card per concept at most. If you need two, you have two concepts.
- Keep the whole `<div>` together (blank lines inside an HTML block end it).

## The "Take it to the lab" bar (`.pv-tolab`)

Closes every topic. One HTML block: the label, the exact challenge linked, and
the skill it proves.

```html
<div class="pv-tolab">
<span class="pv-tolab__label">Take it to the lab</span>
<a href="/range/phase-1/home-lab-directory">Ticket Queue · The Backup Account (INC-1044)</a>
<span class="pv-tolab__skill">Proves · Set up a service account safely</span>
</div>
```

## How the slots map to the article patterns (why these seven)

Kept from "8 AI prompt templates for educational content" and adapted to a
reference-not-a-course model:
- **Reference card** ← Study-Guide pattern (key terms, definitions, highlights).
- **Quick check** ← Quiz/Checkpoint pattern (feedback on every answer).
- **Now do it** ← Scenario-Based-Learning pattern (decision points, feedback,
  theory-to-practice).
- **If you get stuck** ← tiered "varying levels of support" (scaffolding),
  wired to the Preferred-help setting.
- **Anchor** ← real-world connection / prior-knowledge activation.

Dropped as not applicable: grade levels, standards alignment, lesson-plan
scaffolding, learning-style matching — PurveX is not a K-12 course.

## The redesign that presents this

The layout follows the shape so the student feels the two jobs — look it up,
then go do it:
1. **Reference card is its own component** — a bordered, scannable block,
   visually distinct from prose, reused everywhere. The thing they return to.
2. **A persistent "Take it to the lab" bar** closes every topic: the exact
   ticket and the skill it proves, as the primary action. Every reference page
   has one obvious exit into hands-on.
3. **Anchor is a quiet lead line**, not a heading, so the page opens on common
   ground.
4. **Theory is collapsed** — about two short prose slides before the card and
   the check. All-prose means the page is failing.
5. **One visual system** — the same card, border, radius, spacing and button as
   the rest of the portal; muted secondary text; one accent for check / go-to-lab.
```
