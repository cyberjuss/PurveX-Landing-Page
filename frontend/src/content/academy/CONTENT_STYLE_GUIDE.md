# Academy Content Style Guide

Reference doc for anyone (human or Claude) writing lessons, labs, or quizzes for
the academy portal. Not rendered on the site — `loadLesson()` only loads files
explicitly listed in `academy-content.ts`, so this is safe to keep here.

## Voice

Write the way a good instructor talks to a student sitting next to them at the
desk: someone who has done this job, wants the student to get it, and
respects their time. The student should feel taught, not lectured at and not
handed a reference manual.

Three things carry that voice.

1. **It flows.** Each sentence picks up where the last one left off, so the
   student is led from one idea to the next and never dropped into a new
   subject cold. Sentences are complete thoughts of ordinary length, joined
   where the ideas join. No stacks of short fragments, and no sentences so
   long the student loses the thread.
2. **It talks to a person.** Use "you" and "we". Anticipate the question the
   student is about to ask and answer it. Name the part people usually get
   wrong before they get it wrong. Say why a step matters to them on the job,
   in the words a colleague would use, and acknowledge when something is
   genuinely tricky.
3. **It sounds like an instructor.** Set up what you are about to do, walk
   through it, then say what it showed. Point things out ("notice that...",
   "here is the part that matters"). Give a clear instruction when the
   student has to act, and tell them what they should see when they do.

Plain words beat impressive ones. Every technical term is explained in plain
English the first time it appears, then used consistently. If a simpler word
says the same thing, use it. No fluff: every sentence either teaches,
connects, or tells the student what to do. Encouragement is welcome when it is
specific ("that is exactly the check an analyst runs first"), never as
padding.

The student should leave thinking: I understand this environment, I know what
normal looks like, and I can recognize when something does not fit.

Explain the why behind the task, not just what to do. Use concrete examples
from the source only. Treat the environment, systems, users, tickets, and
procedures as a real workplace.

## Instructional order

1. Establish the environment or context first.
2. Explain why that context matters to the analyst.
3. Connect the concept to the actual work the learner will perform.
4. Show what the learner should look for, verify, or question.
5. Reinforce that assumptions should be verified against the environment.
6. Teach what good looks like before discussing what is abnormal.

Use only facts, names, systems, and tickets already in the source. Do not
invent examples to make a lesson sound more complete. If the source does not
support a claim, leave it out.

## Tone and paragraph shape

Lessons are taught, not recited. A paragraph is usually three to five
sentences built around one idea: what it is, why the student should care,
what it looks like on the job, and what to do about it. A paragraph that
states a fact and stops is too short. A paragraph carrying two ideas should
be two paragraphs.

Address the reader as "you" and keep the register warm and steady. Explain
consequences rather than asserting importance. "It would be costly to build
the wrong thing" teaches. "This is critical" does not.

Prose and lists share the work. Prose explains and connects. A list carries
anything parallel: examples, controls, failure modes, the order to check
things in, what to escalate on. If you find yourself writing "X, Y and Z"
inside a sentence and those three are a real set, make them a list.

Do not stack more than three paragraphs without a list, a subheading or a
table between them. A screen of unbroken prose is not thorough, it is hard to
read and a student skims it. Alternate: explain, then enumerate, then explain
what the enumeration means.

The opposite failure still applies. Do not shred an explanation into bullet
fragments. A list item is a parallel item, not a sentence that lost its
paragraph.

No em dashes. No semicolons. No colons inside a flowing sentence: reword the
thought as two sentences or join it with a conjunction or a back-reference.
Structural colons stay, since they are not prose: a label like `Task:`, `Who:`
or `Symptom:`, a speaker or detection line, a timestamp like `8:05`, a source
lead-in in Resources, and anything inside a code block or an interactive block.
Overview owns the baseline. Later tabs teach their own object. Missions stay
scenario plus question. Teaching goes in the hint.

## Sentences carry into each other

A paragraph is an argument, not a stack of facts. Each sentence should pick up
something from the one before it and carry it forward, so a reader is never
dropped into a new subject with no handhold.

Watch for a sentence that opens a brand new subject cold, straight after a full
stop. Usually it wants joining to its neighbour with because, so, which, while
or where, or it wants an opening phrase that names what came before.

Cold:

> None of them prevents a change. A hash does not stop somebody editing a file.

Carried:

> None of them actually prevents a change, because a hash does not stop
> somebody editing a file.

Cold:

> That shapes how you investigate. Confidentiality asks whether anyone could
> have seen this. Integrity asks whether this is still what it was.

Carried:

> That difference shapes how you investigate. Where confidentiality asks
> whether anyone could have seen this, integrity asks whether this is still
> what it was.

Three or more consecutive short declaratives is the signal to re-read. There
are no em dashes, semicolons or colons here, so the joins get made with
conjunctions or a phrase that refers back.

### Every sentence is a handoff

Lesson slides build a paragraph up two lines at a time, so the student meets
every sentence join on its own. Each sentence therefore has to hand off to
the next one. Open with something that points back (that, this, so,
because of that, for example, in other words, even so, by contrast, which
means), or carry a word or idea from the sentence before into the start of
the next. A paragraph's first sentence connects to the paragraph or heading
before it, and a new section opens by saying how it follows from the last.

Vary the joins. "So", "That's why" and "This means" each work once, but the
same opener three times on one slide reads as a tic, not as flow. When a
sentence starts a genuinely new idea, say so plainly ("There's one more idea
to carry forward...") rather than starting cold.

Reference material such as event-ID tables and command explanations is
exempt. Terse is correct there.

## Challenge pages

Challenges get the same voice. The briefing sets the scene the way a lead
would hand you a ticket. Steps say what to do and what you should see. Hints
nudge without giving the answer away, and the explanation that appears after
an answer talks the student through why, including why the tempting wrong
answer is wrong. A miss note is a colleague pointing at where to look again,
never a scolding.

Only the words change when a page is rewritten. Every data attribute, answer,
accepted answer, question id, command, code block and interactive block stays
exactly as it was, and headings stay as they are because they name the slide
and pick its drawing.

### How a mission scenario is built

Every mission scenario, written by hand or by the AI case writers, has the
same five parts in this order. A reader should be able to point at each one.

1. **Who.** A named person with a role from the lab, or a named detection.
   `Jordan Ellis · Finance` or `Defender · Failed sign-in burst`.
2. **Symptom.** What they see going wrong, as an observable fact: an error,
   a wrong value, an action that fails. This is the problem.
3. **Impact.** What stays broken for the business until it is fixed, in one
   clause. Leave it out rather than invent one.
4. **Task.** The one thing the student does, opening with a verb and naming
   the tool and the object: "Use Find to open `jordan.ellis`".
5. **Proof.** The value the student reports, and it must be the value that
   settles the symptom. The answer closes the problem the story opened.

The story is the Who, Symptom and Impact: at most three sentences and about
50 words. The Task line carries the instruction, never the story.

Check every scenario against these before it ships:

- **The real-call test.** Would this person actually contact the desk about
  it? Nobody calls to ask their own job title. They call because something
  that reads the title broke.
- **The symptom test.** Cover the Task line. The story alone still says what
  is wrong.
- **Every detail earns its place.** Each name, system, number and time in the
  story is needed to solve it, or is a decoy put there on purpose. Delete
  anything that is neither.
- **No talk about the exercise.** The story stays inside the job. No
  "warm-up", "quick one", "before Maya's calls start", "practice" or
  "challenge".
- **The answer follows from the symptom.** If the reported value would not
  help the person in the story, the scenario is asking trivia.

> Before: "Quick warm-up before Maya's calls start. Jordan Ellis from Finance
> calls to confirm the job title listed on the account. A new expense system
> imports its job titles from Active Directory, so it needs the value in
> Jordan's Title field."
>
> Why it fails: a meta warm-up, a call nobody would make, and an expense
> system that is mentioned but never matters.

> After: "The new expense system won't let me approve my team's reports, and
> it's showing the wrong job title for me. IT says it copies titles from
> Active Directory. Can you tell me what it has?"
>
> Who: Jordan Ellis, Finance. Symptom: approvals blocked, title looks wrong.
> Impact: the team's expenses are stuck. Task: use Find to open
> `jordan.ellis` and report the Title. Proof: the Title is the value the
> expense system copied.

### Do not pay for flow with commas

Joining every pair of sentences with a comma and a conjunction fixes
choppiness by creating the opposite problem. Keep sentences at a median of
roughly 15 to 20 words and rarely past 40, which is about 240 characters.

When a sentence runs long, split it and open the second one with a phrase that
points back. A backward reference costs no commas and carries the thought just
as well as a conjunction would.

> Long: It numbers every byte it sends and expects the far side to acknowledge
> what it received, resending anything that goes unconfirmed, and the handshake
> is what starts that bookkeeping by having each side declare the number it
> intends to count from.

> Split: It numbers every byte it sends and expects the far side to acknowledge
> what it received, resending anything that goes unconfirmed. The handshake
> starts that bookkeeping, by having each side declare the number it intends to
> count from.

Three commas in one sentence is the signal to re-read it. If the commas are
carrying a genuine set of parallel items, that set probably wants to be a
list instead.

## Structure of an overview tab

The page already prints the week's title and summary above the content, so an
overview never repeats them. It opens with the week's essential question, and
its first heading stays "Overview", matching the tab label in
academy-content.ts.

```
<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>The one question the week teaches the student to answer.</p>
</div>

### Overview

A few paragraphs. What the week covers, why the work matters, what is hard
about it, and what the reader can do by the end. A list can carry the topics
the week covers.
```

Every later tab opens with its own `###` heading and then runs as prose.

## Banned phrases

Never use these or anything in their family:

- "In today's ever-evolving technology landscape"
- "In the world of IT"
- "As technology continues to evolve"
- "It is important to note"
- "Let's dive in"
- "This comprehensive guide"
- "Unlock the power of"
- "At the end of the day"
- "In today's digital age"

No motivational filler added just to pad length. No excessive theory, marketing
language, repetitive summaries, fake corporate scenarios, unnecessary history,
long definitions, or artificially complex language.

## What every technical topic must answer

1. What is it?
2. Why does an IT professional care?
3. What does it look like in a real environment?
4. How would a Help Desk technician encounter it?
5. How would an administrator troubleshoot it?
6. What commands/tools would they use?
7. What logs or evidence would they check?
8. When should the issue be escalated?
9. How could the same issue become a cybersecurity concern?

## Curriculum coverage

**Help Desk** — Windows troubleshooting, user account issues, password resets,
MFA problems, software installation, printer/network troubleshooting,
DNS/DHCP basics, IP addressing, remote support, ticket documentation, hardware
troubleshooting, Windows Event Viewer, basic PowerShell, escalation
procedures, troubleshooting methodology, customer communication.

**Active Directory** — domains and domain controllers, users and groups, OUs,
Group Policy, security vs. distribution groups, NTFS/share permissions,
password policies, account lockouts, authentication, Kerberos basics, LDAP
basics, DNS and AD, computer objects, domain-joining, Group Policy
troubleshooting, delegation, service accounts, AD administration with
PowerShell, common AD failures, least privilege.

**System Administration** — Windows Server, file servers, permissions, DHCP,
DNS, Group Policy, patch management, backup concepts, system monitoring,
PowerShell automation, user lifecycle management, access management.

**Cybersecurity** — CIA triad, authentication/authorization, least privilege,
identity security, endpoint security, vulnerability management, security
logging, SIEM fundamentals, detection engineering, incident response, threat
detection, MITRE ATT&CK, phishing, credential attacks, lateral movement,
privilege escalation, Windows security events.

**SOC/SIEM** — realistic environments: Microsoft Sentinel, Microsoft Defender,
Splunk, Windows Event Logs, Sysmon, Active Directory, Azure, AWS.

## Realistic tickets

Open technical topics with a real Help Desk ticket, e.g. "User cannot log in
after changing their password." Then walk the investigation:

initial symptoms → questions to ask → checks to perform → commands/tools →
likely causes → resolution → documentation → security considerations

Do not reveal the answer up front. The student investigates.

## AD/SysAdmin scenarios to draw from

Account lockouts, cannot access a shared folder, computer cannot authenticate
to the domain, Group Policy not applying, new employee needs access, employee
offboarding, excessive permissions, password policy changes, a failing
service account, DNS breaking domain authentication, suspicious account
activity in Event Viewer.

## Lab structure

Objective, Environment, Starting condition, Task, Commands/tools, Expected
result, Troubleshooting, Security connection, Challenge.

Not every lab is "follow these 10 steps." Some labs hand the student a broken
environment and require them to figure out what's wrong with no guided path.

## Professional judgment

Weave these questions into scenarios rather than answering them for the
student:

- What changed?
- What is the actual symptom?
- Is this a user, system, network, identity, or security problem?
- What evidence supports that conclusion?
- What should I check before making a change?
- Could my fix create a security problem?
- What should I document?
- Should I escalate?

Example of the pattern (file share access): don't say "check permissions."
Make the student work through: Is the user authenticated? Can they reach the
server? Can other users access the share? Is DNS working? Correct group
membership? NTFS permissions? Share permissions? Group Policy issue? Account
locked or disabled? Any evidence of suspicious activity?

## Connect IT to security, every time

Show the full chain a single action runs through:

Help Desk (reset a password) → System Administration (manage the AD account)
→ Security (was the reset legitimate?) → SOC (investigate auth logs for
suspicious activity) → Detection Engineering (build a detection for abnormal
auth behavior).

## Writing style

Use: short explanations, real commands, real examples, real logs, real
troubleshooting, realistic scenarios, practical exercises, technical
reasoning.

Every lesson should leave the student able to say: "I know what this is, I
know how to troubleshoot it, I know how to administer it, and I understand
how it can become a security issue."

## Slides, drawings and drag-and-drop

Lesson tabs show as slides. Every `###` heading starts a slide, and a long
heading breaks at a paragraph past about 110 words. A slide with no picture
of its own gets an animated drawing chosen from its heading. To pick one
yourself, put a note on the line after the heading:

```
### The Three-Way Handshake
<!-- art: handshake -->
```

Drawings: `lock`, `scan`, `server`, `bug`, `radar`, `gauge`, `search`,
`people`, `tree`, `network`, `terminal`, `handshake`, `ports`, `tls`,
`layers`, `transform`, `badge`, `keys`, `door`, `ticket`, `move`, `deck`.

A `sort` block becomes a slide where the student drags cards into boxes.
One line per box: the box name, a colon, then its cards split by `|`.

```sort
prompt: Weakness or actor? Sort each one.
Vulnerability: Unpatched software | A port open that nobody needs
Threat: Malware | An insider
```

An `order` block becomes a slide where the student puts steps in order.
List them in the right order. The slide shuffles them.

```order
prompt: Put the TCP handshake in order.
SYN
SYN-ACK
ACK
```

A `match` block pairs a short term with a definition or a scenario, one
pair a line. The student drags the term onto the line it belongs to. A
`connect` block takes the same lines and has the student draw a wire from
each idea to its partner instead. Use it where the point is how ideas join.

```match
prompt: Match each breach to the way in.
Colonial Pipeline = A VPN account with a leaked password and no MFA
MGM Resorts = A caller talked the help desk into resetting an employee's MFA
```

A `check` block is one question with one right answer, marked `*`. Text
after ` :: ` is what the student reads when they pick that option, so every
wrong answer says why it does not fit. A wrong pick turns red and the student
tries again. `why:` is shown once they find the right one.

```check
prompt: A laptop with an unencrypted drive is stolen. What failed?
level: 2
* Confidentiality :: The thief can read every file.
Integrity :: Nothing was changed.
why: Once a secret has been read, it stays read.
```

A `predict` block is written the same way but goes before the slides that
teach the idea, usually first on the tab. The student commits to a guess,
nothing turns red, and `why:` previews what the next slides explain. Use it
where most people would guess wrong, because that is where it teaches most.

Every lesson tab should give the student something to do, not only read:
at least one `check` or drag activity, and a `predict` on tabs that open a
new idea. Ask the student to apply the idea to a situation ("the drive is
stolen, what failed?") rather than repeat a definition. The week's last
teaching tab closes with a mixed activity across the whole week.

A diagram is inline SVG with `class="lk-fig"`, a `viewBox`, `role="img"` and
an `aria-label` that says in words what the picture shows. Keep the whole
`<svg>` on one line, because a blank line inside ends the HTML block. Color
comes only from these classes, so it works in light and dark: shapes
`f-box`, `f-acc`, `f-bad`, `f-good`, heat cells `f-heat1` to `f-heat3`,
lines `f-line` (add `f-line--acc` for the accent), arrow heads `f-head`,
dots `f-dot`, and text `f-t` (a label), `f-s` (a note) and `f-k` (a small
capital heading). Draw the mechanism the slide teaches, such as a chain, a
grid or a flow, not decoration. A slide with a diagram drops its drawing.

Drawings never repeat inside a week. Each tab keeps the drawing that best
fits its own name, and the concept explainers (`leak`, `lie`, `lockout`,
`riskmix`, `avalanche`, `salt`, `wrongkey`, `mfa`) only appear where their
idea is the slide's or the tab's subject. Pin one with `<!-- art: salt -->`
when the heading does not name the idea.

Cards follow the same rule as the prose: every one must come from the
lesson it sits in. Keep each card short enough to read at a glance.

## Sources for specific facts

A named breach, a date, a figure, a standard or a version needs a source a
student can open. Keep the lesson prose free of links and list the source in
that week's Resources tab under "Sources for this week's facts", one line per
claim: the claim in bold, then the link. A Home Lab lesson has no Resources
tab, so its source goes on its own line straight after the paragraph that
makes the claim. Prefer the primary record (the vendor, the standards body,
the government report) and check that the page itself states the fact.
