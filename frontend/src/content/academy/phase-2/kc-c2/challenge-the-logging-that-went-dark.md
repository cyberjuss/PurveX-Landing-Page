<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Logging That Went Dark</h3>
<p class="ad-brief__ask">Can you catch an attacker turning off the exact log you've used all phase?</p>
<p>Someone disabled Logon auditing on the domain controller, and a known beacon address shows up again.</p>
<ul>
<li>What disabling an audit subcategory actually does, and what still catches it</li>
<li>What a repeated connection attempt proves, and what it doesn't</li>
</ul>
<p>Logging restored, the beacon reported honestly, both escalated at the right urgency.<br>You'll need your hosted lab running, with the domain controller reachable.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 10 solved</span>
</div>

### Turn the Logging Off, Then Watch What Happens

Open PowerShell on the domain controller as an administrator and check the current state of Logon auditing, the subcategory behind every 4624 and 4625 you've read all phase.

```powershell
auditpol /get /subcategory:"Logon"
```

<div class="ad-mission" data-id="kcc-01" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1210 · High</span>
<p><strong>Task:</strong> Report what the command shows for Success auditing on this subcategory, before you change anything.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the current Logon auditing Success state" placeholder="a state" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{enabled}" data-accept="success|on">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Every 4624 you've generated this phase had to come from somewhere. This subcategory is where.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Enabled (Success)</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This is the setting that's been quietly producing every sign-in event you've read since Week 1. It's on by default, which is exactly why an attacker who wants to blind you has to actively turn it off.</p>
</div>
</div>
</div>
</div>

Now disable it.

```powershell
auditpol /set /subcategory:"Logon" /success:disable /failure:disable
```

<div class="ad-mission" data-id="kcc-02" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1210 · High</span>
<p><strong>Task:</strong> That change itself writes an event. Find it in the Security log and report its event ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the audit-policy-change event ID" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4719}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This week's lesson named this exact event as the one that catches a policy change like this one.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>4719</code></p>
</div>
<div>
<span>Why it matters</span>
<p>4719 exists specifically because Windows itself treats a change to its own audit policy as worth recording. An attacker can turn off the logging that watches everything else, but turning off the logging that watches audit policy changes is a separate fight they haven't won yet here.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcc-03" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1210 · High</span>
<p><strong>Task:</strong> With Logon auditing now disabled, attempt one more deliberately wrong sign-in against your own account, the same way you did back in Week 1. Does a new 4625 appear for this attempt?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for whether a new 4625 appears" placeholder="yes or no" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{no}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You just turned off the exact subcategory responsible for generating this event.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>No</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The sign-in attempt still happened. It's just no longer written down anywhere. That's the entire danger of this stage: not that the attacker becomes invisible by hiding, but that the system itself stops keeping the record that would have caught them.</p>
</div>
</div>
</div>
</div>

### Name It and Restore It

<div class="ad-mission" data-id="kcc-04" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Task · INC-1210 · High</span>
<p><strong>Task:</strong> Which ATT&CK technique names disabling an audit subcategory like this one?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the disable-logging technique ID" placeholder="T####.###" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{t1562.002}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This week's lesson named this exact technique as the one that tends to turn up at this stage.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>T1562.002</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Impair Defenses: Disable Windows Event Logging gains an attacker nothing by itself. Its entire purpose is to make every other stage around it harder to see, which is exactly why it clusters here rather than standing alone.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcc-05" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1210 · High</span>
<p><strong>Task:</strong> Restore the logging. Run the command to re-enable Logon auditing, then confirm with <code>auditpol /get /subcategory:"Logon"</code> and report the Success state it now shows.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the restored Logon auditing state" placeholder="a state" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{enabled}" data-accept="success|on">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>auditpol /set /subcategory:"Logon" /success:enable /failure:enable</code></p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Enabled (Success)</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Restoring the setting an attacker disabled is containment here, the same way disabling a rogue account was containment back in Week 10. Every sign-in attempt from this point forward is recorded again.</p>
</div>
</div>
</div>
</div>

### Read the Beacon Honestly

<div class="ad-mission" data-id="kcc-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 02 · Correlation · INC-1211 · High</span>
<p><strong>SOC Analyst · Follow-Up · 3:20 PM</strong><br>Alongside the audit-policy change, the same repeated outbound connection attempt to 203.0.113.77:4444 you first read back in Week 2's process-tree hunt shows up again, this time from a different process.</p>
<p><strong>Task:</strong> A process-creation log shows this connection was attempted several times, a few minutes apart. Does that log, by itself, prove the destination responded and a session was established? Enter the corresponding letter.<br><strong>A</strong> Yes, because the attempts kept repeating, so something must have answered.<br><strong>B</strong> No, because a process-creation log never records network activity at all.<br><strong>C</strong> No. It shows an attempt was made. Whether it succeeded needs separate network evidence.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for what a repeated connection attempt does and does not prove" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This week's lesson drew this exact line: an attempt and a completed channel are different findings.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">A connection attempt and a completed, two-way session are different claims. One doesn't automatically prove the other.</div>
<div class="ad-miss" data-guess="b">This log did record the attempt, through the command line that launched it. What it can't show is whether the far side answered.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>C. The log shows an attempt, not a confirmed session</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Claiming a completed Command and Control channel from process-creation evidence alone is exactly the overreach this week's lesson warned against. Report what the evidence actually shows: a repeated attempt to a known-bad destination, which is itself serious, without claiming more certainty than the log supports.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcc-07" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 02 · Correlation · INC-1211 · High</span>
<p><strong>Task:</strong> What kind of evidence would actually let you confirm whether this connection succeeded? Enter the corresponding letter.<br><strong>A</strong> Network telemetry, such as firewall or connection logs showing the traffic was allowed through.<br><strong>B</strong> The beacon process's exit code, which shows whether the connection worked.<br><strong>C</strong> Re-running the same process-creation query over a longer time window.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for what would confirm the connection succeeded" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A process-creation log and a network connection log answer different questions.</p>
<ul>
<li>One tells you what was attempted.</li>
<li>The other tells you what the network actually allowed.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">A process can exit cleanly whether or not the far side answered. Only the network side records whether the traffic was let through.</div>
<div class="ad-miss" data-guess="c">The same log, queried again, still only shows the same kind of evidence: an attempt. It can't answer a question it was never built to answer.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>A. Network-level telemetry</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Different logs answer different questions. A process log tells you what a machine tried to do. A firewall or connection log tells you what the network actually let through. Confirming a completed C2 session takes the second kind, which is exactly the gap the Keys to the Domain capstone's review named across every campaign this phase built.</p>
</div>
</div>
</div>
</div>

### Classify and Decide

<div class="ad-mission ad-mission--capstone" data-id="kcc-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Classification · INC-1212 · Critical</span>
<p><strong>Task:</strong> Classify this case, combining the disabled audit policy and the repeated beacon attempt. Enter the corresponding letter.<br><strong>A</strong> False positive. Audit settings get changed for legitimate reasons sometimes.<br><strong>B</strong> True positive. An unauthorized audit change plus repeated beacon attempts has no routine explanation.<br><strong>C</strong> Cannot be classified without proof the beacon connection fully succeeded.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for classifying the audit change and beacon together" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You don't need a confirmed session to classify this finding. The attempt itself, paired with the audit change, is already enough.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">A legitimate audit-policy change would have a ticket behind it, and it wouldn't coincide with a beacon attempt to a known-bad destination.</div>
<div class="ad-miss" data-guess="c">The last two tickets already established that you can report an attempt honestly without proving a completed session, and that an attempt is still a real, classifiable finding.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. True positive</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Two findings that each, alone, might have an innocent explanation stop having one once they land together: logging turned off right as a known-bad destination gets repeatedly contacted. Neither needs to be certain beyond doubt on its own for the pair to be classifiable.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="kcc-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Escalation · INC-1212 · Critical</span>
<p><strong>Task:</strong> Decide this case's priority and severity, in TRACE's form.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the priority and severity of an active blinding attempt plus beacon" placeholder="P#, severity" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{p1, critical}" data-accept="p1,critical|p1 critical">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Weigh this against Week 10's finding.</p>
<ul>
<li>Week 10's entrenched privileged access already earned P1.</li>
<li>Actively blinding logging while reaching a known-bad destination is at least as urgent.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="p2, medium|p2 medium">Entrenched privileged access alone already earned P1 in Week 10. Active logging sabotage paired with a live beacon attempt is at least that urgent.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>P1, Critical</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An attacker actively working to blind your SOC, while reaching toward infrastructure they control, is as close to "in progress, right now" as a finding gets. The logging is already restored. What's left is finding what else this access touched, which is where next week's stage picks up.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcc-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Recall · INC-1212 · Critical</span>
<p><strong>Task:</strong> Why does this week's Command and Control stage cover more than the beacon itself, as this case showed? Enter the corresponding letter.<br><strong>A</strong> ATT&CK lists disabling event logging as a Command and Control technique, so it belongs here by definition.<br><strong>B</strong> Turning off the logging that would catch the channel is done for the same reason, at the same time.<br><strong>C</strong> Any change to audit policy counts as Command and Control.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for why C2 covers more than the beacon" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You worked both halves of this case in the same week: the beacon, and the audit-policy change that tried to hide it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. Hiding the channel is part of setting it up</code></p>
</div>
<div>
<span>Why it matters</span>
<p>ATT&CK itself files T1562.002 under Defense Evasion, not Command and Control. The kill chain groups moves by what they're for: an attacker reaching home has every reason to make sure nobody's watching, so blinding the SOC and calling home land in the same stage.</p>
</div>
</div>
</div>
</div>

### Why It Matters

Everything the attacker did this week was aimed at the same thing: making the next stage invisible before it happened. Turning the logging back on and reporting the beacon attempt honestly, without overstating what it proved, is what keeps the case built on what actually happened instead of what would make the best story.
