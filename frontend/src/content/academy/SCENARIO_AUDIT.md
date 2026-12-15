# Mission scenario audit

Every handwritten mission (172: 131 standard and 41 capstone) checked against
"How a mission scenario is built" in CONTENT_STYLE_GUIDE.md. Audited 2026-12-14.

| Result | Count |
| --- | --- |
| Pass | 53 |
| Lab check with no story (decision needed, see below) | 12 |
| Quick fix (one mechanical change) | 77 |
| Rewrite the story | 30 |

## Failure codes

- **W** No named Who. A role label ("IT Lead", "SOC Queue", "Compliance Lead",
  "Situation:") instead of a person from the cast or a named detection.
- **S** No symptom. Nothing is going wrong: a hypothetical, a trivia request,
  or a concept question with no situation.
- **M** Talks about the exercise or the course ("the lesson", "this phase",
  "your lab", "training pod", "you found the account", "Run the command above").
- **L** The story lectures or gives away the method ("Windows logs this event
  whenever…", "the raw attribute will show it").
- **T** The instruction sits in the story and the Task line is a stub
  ("Start by finding the task…" / Task: "Report its exact name.").
- **P** The proof does not settle the symptom (a member count, a department, a
  tab name), or the answer is already printed in the Task line.
- **X** Over about 50 words, or ends on a rhetorical question.
- **D** Duplicate of another mission's story, or breaks continuity.

## Patterns worth fixing in bulk

1. **Phase 2 campaigns have no cast.** Almost every campaign mission is "IT Lead"
   or "SOC Lead". Phase 1 already has Alex Rivera as the IT lead and Priya Shah in
   Operations; reusing them fixes W on about 40 missions with no other change.
2. **Phase 1 Client Data and the AD CTF use "Situation:" prose** with no caller.
   Turn each into a person and a symptom, as the Desk calls already do.
3. **Copy-paste campaign steps.** "Close Its Channel" (cp-04, od-05, pi-02),
   "the scheduled task nobody created" (cp-03, od-04, pi-01) and "a file with no
   reason to be there / Take It Off the Share" (od-06/ao-01, od-07/ao-02) are the
   same text with a different port or path. Each campaign should give its own
   reason the step matters.
4. **Answers printed in the Task.** cp-04, od-05 and pi-02 name the port they
   ask for; od-07 and ao-02 name Quarantine; bt-03 names Server Admins.
5. **Checksum answers.** Many tickets ask for a value only so the answer can be
   checked (a member count, a department, a word in a Description). Ask for the
   value that closes the caller's problem instead.

## Decision needed: lab checks

nm-01, tr-02, tr-03, tr-04, tr-05, tr-06, sm2-01, sm2-03, mw2-01, mw2-03,
la2-01 and la2-03 have no story at all. They check the student's own lab right
after a lesson command ("Run the command above. What does it report?").
Options: (a) add "lab check" to the standard as a named exception with no
story, keeping only the Task, but with no talk about the lesson; or (b) give
each one a caller and a symptom like the rest.

## Phase 1

| Mission | Codes | Fix |
| --- | --- | --- |
| cd-01 Where the Numbers Live | W | Quick |
| cd-02 Counting the Book | W S | Rewrite: hypothetical breach, nothing wrong |
| cd-03 Waiting on Paperwork | W | Quick |
| cd-04 One Signature on Every Payment | W S T | Rewrite: "Start with the vendor payments" is the task |
| cd-05 The Batch That Did Not Balance | W | Quick |
| cd-06 Fingerprint the Register | W S | Rewrite: hypothetical, nothing wrong |
| cd-07 Who Can Read the Register | W L | Quick: drop the "not yet a complete review" note from the Task |
| d1-01 Which Group Is Jordan In? | W | Quick: drop "Nobody on the desk has looked yet" |
| d1-02 Who Is an Admin? | W S L | Rewrite: a list request plus "attackers want these most" |
| d1-03 Where Are the Access Groups? | W P | Rewrite: the OU name does not help the auditor |
| d1-04 The Folder That Is Not an OU | W S L | Rewrite: story explains container vs OU |
| d1-05 What Is the Admin Group For? | W L | Quick: story names the Description field |
| d1-06 Is Priya on the Help Desk Group? | W L | Quick: drop "a title is only a label…" |
| d1-07 Who Is the Settlements Coordinator? | W S | Rewrite: no reason for the call |
| d1-08 What Is the Workstation Called? | W | Quick |
| d1-09 How Many People Hold IT's Elevated Access? | W L | Quick |
| d1-10 How Many Departments Are There? | W S | Rewrite: trivia request |
| dk-06 Record the Ticket | P | Quick: the Properties tab name does not help Alex |
| dk-07 Read the Raw Attribute | S L | Rewrite: no symptom, and the story names the method |
| dk-09 Which Last Logon to Trust | S | Quick: give it a present-day symptom |
| dk-11 The Same Mistake Twice | X | Quick: 60 words; Theo's job title is never used |
| dk-12 Right Group, Not Too Much Group | P | Quick: reports a group you did not touch |
| dk-15 Force It Without Touching It | X L | Quick |
| dk-19 The Audit Comes Back to Maya | D | Quick: says "last month"; the fix was two weeks ago |
| tq-01 Missing Announcements | P | Quick: member count does not close Jamie's problem |
| tq-03 New Hire Access | W P | Rewrite: four jobs in one Task; answer is a side detail |
| tq-04 The Backup Account | W | Quick |
| tq-05 The Transfer That Did Not Happen | W | Quick |
| tq-11 Contractor Offboarding | W P | Quick |
| tq-13 Audit Finding | W | Quick |
| tq-15 Group Cannot Open the Share | W P | Quick |
| tq-17 Vendor Remote Access Left Open | W | Quick |
| tq-18 Screens That Never Lock | W | Quick |
| tq-20 Payroll Works for Some People | X M | Quick: 65 words; Task says "In this lab…" |
| tq-21 Nothing Stops Password Guessing | P | Quick: event ID does not answer the insurer |
| tq-25 A Workstation Nobody Uses | P | Quick |
| w1-03 Bring the File Shares Back | X | Quick: 70 words, ends on a riddle |
| w1-05 Rank the Weekend | W | Quick: "CISO" needs a name |
| w1-06 The Contractor Who Should Already Be Gone | P | Quick: department does not close the ticket |
| w1-09 The Weekend Report's Forgotten Password | X L | Quick |
| w1-10 Pick the Pattern, Not the Mistake | W | Quick |
| w2-04 Crack the Shared Hash | X L | Quick: story explains unsalted hashes |
| w2-07 Cut the Vendor Loose | P | Quick: "the word its Description uses" is trivia |
| w2-08 A Second Name in the Table | P | Quick |
| w3-06 Spot the Beacon | D L | Rewrite: same person, time and story as w3-01 |
| w3-07 Follow the Whole Conversation | M | Quick: "You read the password out of one field" |
| w4-02 The MFA Exemption Request | W | Quick: "CFO" needs a name |
| w4-05 Change One Number in the URL | W | Quick |
| w4-07 The Service Account With No Record | X | Quick: 75 words, rhetorical close |
| w4-08 The Workstation Nobody's Touched | X | Quick: 70 words, rhetorical close |
| w4-09 The Password Compliance Almost Missed | X | Quick: "what does one quiet exception cost…" |
| w4-10 Name the Missing A | W M | Quick: "from earlier in this review" |

Pass (45): dk-01, dk-02, dk-03, dk-04, dk-05, dk-08, dk-10, dk-13, dk-14,
dk-16, dk-17, dk-18, dk-20, tq-02, tq-12, tq-14, tq-16, tq-19, tq-22, tq-23,
tq-24, w1-01, w1-02, w1-04, w1-07, w1-08, w2-01, w2-02, w2-03, w2-05, w2-06,
w2-09, w2-10, w3-01, w3-02, w3-03, w3-04, w3-05, w3-08, w3-09, w3-10, w4-01,
w4-03, w4-04, w4-06.

## Phase 2

| Mission | Codes | Fix |
| --- | --- | --- |
| bt-01 Build the Baseline | W S | Quick |
| bt-02 Name the Extra Access | W M | Rewrite: "You found the account…" |
| bt-03 Fix the Baseline | W P | Quick: the answer is in the story |
| nm-02 (Self-Check) | M | Rewrite: about the lesson, not the job |
| nm-03 (Self-Check) | M | Rewrite: "never named in the lesson… in this course" |
| sl-01 Count the Spray | W L | Quick |
| sl-02 The One That Got Through | W M S | Rewrite: "read past the failures" is a puzzle hint |
| sl-03 Unlock the Real Lockout | W L | Quick |
| tq-06 A Second Target | L | Quick: drop the narrator line |
| tq-08 Why the Privileges? | L | Quick: story explains event 4672 |
| tq-09 Mistake or Attack? | M | Quick: "Here is what you have so far" |
| cp-03 What They Left Running | W T D | Rewrite |
| cp-04 Close Its Channel | W P D | Quick: port is in the Task |
| cc-11 Write the Detection | W M | Quick: "this phase's detection-writing week" |
| cc-12 Name the Stage That Never Happened | W M P | Rewrite |
| rk-01 Read the Ticket Request | W L | Quick |
| rk-02 Find the Account Behind It | W S L | Rewrite |
| rk-03 Close the Attack Surface | W | Quick |
| rk-04 Check What Let This Happen | W S L | Rewrite |
| rk-05 Enable Directory Service Access Auditing | W L T | Rewrite |
| rk-06 Know What You Are Looking For | W M | Quick |
| rk-07 Rule Out the Legitimate Case First | W M | Quick: "in your lab" |
| rk-08 Read the Richer Log | W S L | Rewrite: a tooling note, nothing wrong |
| rk-09 Two Techniques and No Malware | W M | Rewrite: "You've worked four campaigns this phase" |
| zt-01 Find What It Actually Trusts | W | Quick |
| zt-02 Scope SMB Access | W M | Quick: "This training pod's…" |
| od-02 Correlate a Network Logon | W L | Quick |
| od-04 What They Left Behind | W T D | Rewrite |
| od-05 Close Its Channel | W P D | Quick: port is in the Task |
| od-06 Find What They Were After | W | Quick |
| od-07 Take It Off the Share | W T P | Rewrite: answer "Quarantine" is in the Task |
| od-08 No Delivery and No Problem | W S | Quick |
| od-09 Three Campaigns and One Rule… | W M | Quick: "This phase's three campaigns" |
| rc-01 Four Names That Were Never Real | W L | Quick |
| dl-01 Find the Disguise | W L | Quick |
| pc-03 Hash It and Check It | W T P | Rewrite: asks how many bits SHA-256 is |
| pi-01 Find What Got Planted | W | Quick |
| pc-05 Capture the Beacon Live | W M | Quick |
| pi-02 Close Its Channel | W T P D | Rewrite: "stop it from happening again" is the whole story |
| ao-01 Find What Got Collected | W D | Quick |
| ao-02 Take It Off the Share | W P D | Quick |
| pc-10 Two Chains and One Pattern | W M | Quick |
| tr-01 (T · Technique) | M | Quick: "You found this by hand in Week 2" |
| tr-08 Close What's Still Open | L P | Quick |
| sm2-06 (Design Question) | M | Rewrite: "Later this phase you will find…" |
| sm2-04 (Policy Question) | M T | Rewrite: "Explain to Alex…" is the task |
| sm2-05 (Overnight Review) | L | Quick: the Task line explains the codes |
| sm2-02 (Documentation Review) | M | Quick |
| mw2-02 (Containment) | M | Quick: "Run the command above" |
| mw2-05 (Triage Question) | S | Quick: "Suppose…" |
| mw2-04 (Design Question) | W S | Rewrite: concept quiz, no situation |
| la2-05 (Baseline Review) | M X | Rewrite: "were both genuinely you. Now suppose…" |
| la2-02 (Process Review) | M | Quick |
| la2-06 (Alert Review) | W | Quick |
| la2-04 (Design Question) | S | Quick |

Pass (8): th-01, tq-07, tq-10, tr-07, sm-01, sm-02, mw2-06, mw2-07.

Lab checks (12): nm-01, tr-02, tr-03, tr-04, tr-05, tr-06, sm2-01, sm2-03,
mw2-01, mw2-03, la2-01, la2-03.
