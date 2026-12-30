```predict
prompt: An alert says "Unusual file activity on the Finance share." Which question should you answer first?
* What exactly happened: which file, and what changed :: Until you know what the alert is about, every other question has nothing to attach to.
Why the attacker did it :: Why usually comes last, and intent is impossible to judge until you know what happened, when and by whom.
why: Investigations start with the concrete facts and work toward meaning. Jumping to why is how analysts end up defending a story instead of the evidence.
```

### The Five Ws
<!-- art: detective -->

Journalists have used five questions for over a century to make sure a story is complete, covering **who, what, when, where and why**. They work just as well for an alert, because an investigation is a story you have to prove. A ticket that answers all five is one Tier 2 can act on without calling you back.

| Question | What it asks | Where the evidence usually is |
| :---- | :---- | :---- |
| **What** | What happened, exactly? | The alert, the file, the event ID |
| **When** | When did it happen, and when was it noticed? | Event timestamps, file times |
| **Where** | Which system, share, folder or address? | Host names, paths, source IPs |
| **Who** | Which account did it, and is that account the person? | The event's account fields, the file's owner, the directory |
| **Why** | Why does it matter, and what was it for? | Context: the person's role, their hours, what the business expects |

Many analysts add a sixth, **how**: how did it happen, which is the question the kill chain weeks answer stage by stage. For a first look, the five are enough.

### Each W Has a Trap

The questions are simple. The traps are in the answers.

- **What:** the alert's name is not the finding. "Unusual file activity" is what the rule saw. "A program dressed up as a PDF, saved to the Finance share" is what happened.
- **When:** check the time zone and the clock. 2:14 AM and 2:14 PM are twelve hours and one whole story apart, and a log in UTC will not match a person's working day in local time.
- **Where:** be specific. "The file server" is not a location. `C:\PurveX\Shares\Finance\Invoice_0923.pdf.exe` is.
- **Who:** an account is not a person. The evidence can prove which account did something. It cannot prove who was at the keyboard. "Done by jordan.ellis's account" is a fact. "Jordan did it" is a guess until someone confirms it.
- **Why:** intent is the hardest thing to prove, so say what you know. "A wire approval file changed on a Saturday, with no change ticket" is evidence. "Jordan is committing fraud" is a conclusion you are not in a position to draw.

```sort
prompt: Fact or assumption? Sort each line from a draft ticket.
level: 2
Fact: The file was last written at 02:14 on a Saturday | The file's owner is jordan.ellis | No change ticket mentions the file
Assumption: Jordan changed the file in person | Someone asked Jordan to change it | The change is fraud
```

### Answer With Evidence, Not Memory

For each W, write down where the answer came from. "Owner jordan.ellis, from Get-Acl" lets anyone repeat your check in ten seconds. "Owner jordan.ellis" on its own asks them to trust you. When an AI summary gives you an answer, the same rule applies, because it is a claim until you have found the evidence behind it.

```match
prompt: Match each W to where you would find its answer for a file on a share.
What = The file's contents
When = The file's LastWriteTime
Where = The file's full path
Who = The file's owner, then the account in the directory
Why it matters = The account's role and hours, and what the firm's process expects
```
