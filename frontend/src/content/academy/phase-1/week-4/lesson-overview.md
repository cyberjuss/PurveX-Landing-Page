<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>Who are you, what are you allowed to do, and who checks every time?</p>
</div>

```predict
prompt: First American Financial exposed about 885 million documents when a visitor could change one number in a web address and see someone else's file. Which step failed: proving who the visitor was, or checking what they were allowed to see?
* What they were allowed to see :: The site never checked whether the visitor was entitled to that document. Identity was not the problem; the permission check was missing.
Proving who the visitor was :: Anyone could reach the documents without pretending to be someone else, so authentication was not what broke.
why: Authentication asks who you are; authorization asks what you may reach. They fail separately, and this one failed on authorization.
```

### Overview

Every sign-in, and every click that follows it, answers two separate questions:

<ul>
<li><strong>Who are you?</strong></li>
<li><strong>Now that the system knows, what are you allowed to do?</strong></li>
</ul>

In everyday speech we squash both into one word, "access." But keeping them apart is the foundation of this week, because they fail separately, get attacked separately and get fixed by different people.

Three pieces share that work:

- **Authentication** proves somebody is who they claim to be, at the front door.
- **Authorization** takes an identity the system already trusts and decides what it may reach.
- **Access control** enforces that decision on every single request, not just once at sign-in.

<div style="display:flex;flex-wrap:wrap;gap:4px;margin:1rem 0;">
<span style="flex:1 1 130px;padding:0.6rem 0.7rem;border-top:3px solid var(--rd-accent);background:color-mix(in srgb, var(--rd-accent) 7%, transparent);">
<span style="display:block;font-family:var(--font-mono, ui-monospace, monospace);font-size:0.72em;color:var(--rd-accent);">01</span>
<strong style="display:block;font-size:0.92em;">Authentication</strong>
<span style="font-size:0.8em;color:var(--rd-ink-3, #94a3b8);">Who are you?</span>
</span>
<span style="flex:1 1 130px;padding:0.6rem 0.7rem;border-top:3px solid var(--rd-good, #16a34a);background:color-mix(in srgb, var(--rd-good, #16a34a) 7%, transparent);">
<span style="display:block;font-family:var(--font-mono, ui-monospace, monospace);font-size:0.72em;color:var(--rd-good, #16a34a);">02</span>
<strong style="display:block;font-size:0.92em;">Authorization</strong>
<span style="font-size:0.8em;color:var(--rd-ink-3, #94a3b8);">What may you reach?</span>
</span>
<span style="flex:1 1 130px;padding:0.6rem 0.7rem;border-top:3px solid var(--rd-warn, #d97706);background:color-mix(in srgb, var(--rd-warn, #d97706) 7%, transparent);">
<span style="display:block;font-family:var(--font-mono, ui-monospace, monospace);font-size:0.72em;color:var(--rd-warn, #d97706);">03</span>
<strong style="display:block;font-size:0.92em;">Access control</strong>
<span style="font-size:0.8em;color:var(--rd-ink-3, #94a3b8);">Checked on every request</span>
</span>
<span style="flex:1 1 130px;padding:0.6rem 0.7rem;border-top:3px solid var(--rd-ink-3, #94a3b8);background:color-mix(in srgb, var(--rd-ink-3, #94a3b8) 7%, transparent);">
<span style="display:block;font-family:var(--font-mono, ui-monospace, monospace);font-size:0.72em;color:var(--rd-ink-3, #94a3b8);">04</span>
<strong style="display:block;font-size:0.92em;">Accounting</strong>
<span style="font-size:0.8em;color:var(--rd-ink-3, #94a3b8);">What did you do?</span>
</span>
</div>

Deciding what someone may do and enforcing it on every request are different steps, and that gap is where most things go wrong. You'll also hear these ideas grouped as "Triple A": authentication, authorization and accounting, where accounting is the record of who did what.

Most real breaches start right here, rather than with clever malware. Each of these well-documented cases failed at a different point in that chain:

| Breach | The way in | What it cost | What failed |
|---|---|---|---|
| Colonial Pipeline, 2021 | A VPN account with a leaked password and no MFA | Ransomware that led Colonial to shut down the pipeline carrying about 45% of the US East Coast's fuel | **Authentication** |
| MGM Resorts, 2023 | A caller who reportedly talked the IT help desk into resetting an employee's MFA | Ransomware that disrupted hotels and casinos for days | **Authentication**, broken through a person |
| First American Financial, 2019 | Changing one number in a web address, with no check that the visitor was allowed to see the document | About 885 million mortgage and banking documents left reachable | **Authorization** |

None of them needed sophisticated tools:

<ul>
<li>Two were a valid credential used by the wrong person</li>
<li>The third was an application that never asked whether the visitor was entitled to the document</li>
</ul>

Since 2021, broken access control has sat at number one on the OWASP Top 10, the best-known list of web application risks.

```connect
prompt: Connect each word to its job.
level: 1
Authentication = Proves somebody is who they claim to be
Authorization = Decides what an established identity may reach
Access control = Enforces that decision on every single request
```

```match
prompt: Match each breach to the way in.
level: 1
Colonial Pipeline = A VPN account with a leaked password and no MFA
MGM Resorts = A caller reportedly talked the help desk into resetting an employee's MFA
First American Financial = Changing one number in a web address, with no check on the visitor
```

### Where You Meet This on the Job

Over your career, you'll probably sit in each of these seats, and each one meets this week's ideas differently:

- **Help desk.** Resetting passwords and MFA makes you part of the authentication system itself, which is exactly why attackers call the desk.
- **Systems administrator.** You decide who belongs to which group, and since groups grant permissions, every extra membership you hand out is a door someone may walk through later.
- **SOC analyst.** You read the record the other two leave behind, where sign-in logs and group changes show when someone isn't who they claim or is reaching further than their job needs.
