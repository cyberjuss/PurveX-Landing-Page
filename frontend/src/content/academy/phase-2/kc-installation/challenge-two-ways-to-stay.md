<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Two Ways to Stay</h3>
<p class="ad-brief__ask">Can you catch an attacker entrenching themselves two different ways?</p>
<p>A new account with no HR record, and an existing one quietly escalated.</p>
<ul>
<li>The two events each path writes</li>
<li>Why one of them is harder to notice than the other</li>
</ul>
<p>Both paths caught, classified, and contained without destroying the evidence.<br>You'll need your hosted lab running, with the domain controller reachable.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 10 solved</span>
</div>

### Build Path One: A New Account

Open PowerShell on the domain controller as an administrator and create an account with no ticket behind it, the way an attacker's backdoor would look.

```powershell
New-ADUser -Name "temp-sync-svc" -SamAccountName "temp-sync-svc" -Enabled $true -AccountPassword (ConvertTo-SecureString "TempSync-2026!" -AsPlainText -Force)
```

<div class="ad-mission" data-id="kci-01" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1200 · Medium</span>
<p><strong>Task:</strong> Open Event Viewer and find the event this creation just wrote to the Security log. Report its event ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the account-creation event ID" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4720}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Filter the Security log for events generated in the last minute and look for the one naming "temp-sync-svc".</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>4720</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Every account creation on the domain writes this same event, whether it's HR onboarding a real hire or an attacker leaving themselves a way back in. The event alone never tells you which. What tells you is whether a ticket exists to match it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kci-02" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Task · INC-1200 · Medium</span>
<p><strong>Task:</strong> That 4720 names the account that created temp-sync-svc, under a field called Creator Subject. Which of the 5 W's does that field answer?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for which of the 5 W's Creator Subject answers" placeholder="one word" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{who}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You've named this same answer twice already this phase, for an Account Name field and a Sysmon User field.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Who</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Creator Subject is this event's version of the same field you've now read three different ways this phase: as Account Name on a 4625, as Sysmon's User field, and now here. Different logs, same job.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kci-03" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Task · INC-1200 · Medium</span>
<p><strong>Task:</strong> A new account with no HR record behind it. Which ATT&CK technique names this specific path? Use the <code>T####.###</code> format.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the account-creation technique ID" placeholder="T####.###" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{t1136.002}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This week's lesson named two techniques. This path creates something that didn't exist before, rather than escalating something that already did.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="t1098">That technique covers escalating an account that already exists. You created a brand new one instead.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>T1136.002</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Create Account: Domain Account names exactly this move: a new identity, created specifically so losing one foothold doesn't mean losing access entirely.</p>
</div>
</div>
</div>
</div>

### Build Path Two: An Existing Account, Escalated

Now take an account that already exists and give it more power than it had, the second path to the same goal.

```powershell
Add-ADGroupMember -Identity "Domain Admins" -Members "temp-sync-svc"
```

<div class="ad-mission" data-id="kci-04" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1201 · High</span>
<p><strong>Task:</strong> Find the Security log event this group change just wrote. Report its event ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the group-membership-change event ID" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4728}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Domain Admins is a security-enabled global group, which has its own dedicated event for a member being added.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4720">That's the account-creation event from the first path. This one is a membership change to an account that already existed.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>4728</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Event 4728 is the dedicated signal for a member added to a security-enabled global group, a different event entirely from 4720's new-account signal. Telling them apart is what lets you name which of the two paths you're actually looking at.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kci-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Task · INC-1201 · High</span>
<p><strong>Task:</strong> Which ATT&CK technique names this second path, an existing account escalated rather than a new one created?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the account-escalation technique ID" placeholder="T####" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{t1098}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You already ruled this one out as the wrong answer for the first path. Here, it's the right one.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>T1098</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Account Manipulation covers changing what an account can do, rather than creating a new one. Same goal as T1136.002, entrenched access that survives a single password reset, reached by a completely different move.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kci-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Task · INC-1201 · High</span>
<p><strong>Task:</strong> Why might a real attacker actually prefer this second path over creating a brand new account? Enter the corresponding letter.<br><strong>A</strong> It's technically impossible to create a new account on most domains.<br><strong>B</strong> An existing account keeps its history and apparent legitimacy. There's no new name on the roster to notice, only a permission that changed.<br><strong>C</strong> There's no real advantage either way.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for why escalating beats creating" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think about what a routine review actually checks.</p>
<ul>
<li>A list of accounts, against HR records.</li>
<li>A list of privileged members, against authorization.</li>
<li>One of these changes shows up as a new line on the first list.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">You just created one yourself, with a single PowerShell command. It's routine, not impossible.</div>
<div class="ad-miss" data-guess="c">The lesson draws a real difference: a new account is a new name to notice, while an escalated one keeps everything that already made it look legitimate.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. No new name to notice</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A routine review checking accounts against HR records would flag temp-sync-svc immediately as a name nobody requested. The same review checking Domain Admins membership against authorization has to notice that an existing, already-familiar account's permissions changed, which takes a closer comparison than just scanning for a new name.</p>
</div>
</div>
</div>
</div>

### Classify and Contain

<div class="ad-mission ad-mission--capstone" data-id="kci-07" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Classification · INC-1202 · Critical</span>
<p><strong>SOC Lead · Weekly Access Review · 3:00 PM</strong><br>Neither temp-sync-svc's creation nor its addition to Domain Admins matches an open HR ticket or a change record.</p>
<p><strong>Task:</strong> Classify this case. Enter the corresponding letter.<br><strong>A</strong> False positive. IT creates service accounts all the time.<br><strong>B</strong> True positive. Two separate, unauthorized changes both land on the same account and both point toward the same entrenched, privileged access.<br><strong>C</strong> Cannot be classified until the account is actually used to do something.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for classifying the two unauthorized changes" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Neither change is suspicious alone.</p>
<ul>
<li>It's the absence of any authorizing record for either one that makes this a finding.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Service accounts are routine when a ticket backs them. This one has no ticket for either change, and that's what makes it a finding rather than routine administration.</div>
<div class="ad-miss" data-guess="c">Installation is complete and classifiable the moment the entrenchment exists. You don't need to wait for the account to be used before calling this a finding.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. True positive</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Routine review is the defense this lesson named, and it's exactly what caught this: checking both changes against the authorization record that should back them, and finding neither one there.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="kci-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Escalation · INC-1202 · Critical</span>
<p><strong>Task:</strong> Decide this case's priority and severity, in TRACE's form.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the priority and severity of entrenched privileged access" placeholder="P#, severity" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{p1, critical}" data-accept="p1,critical|p1 critical">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Week 10's confirmed foothold on an admin account already earned P1. This finding is that same admin-level access, entrenched two separate ways.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="p2, medium|p2 medium">A single confirmed admin-level foothold already earned P1 in Week 10. This finding is two separate, confirmed paths to that same level of access.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>P1, Critical</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Domain Admins membership on an unauthorized account, backed up by a second, independent unauthorized account, is as entrenched as privileged access gets. Both paths need containing before this case closes.</p>
</div>
</div>
</div>
</div>

### Contain Without Destroying the Evidence

<div class="ad-mission ad-mission--capstone" data-id="kci-09" data-attempts="0">
<span class="ad-mission__num">Containment · INC-1202 · Critical</span>
<p><strong>Task:</strong> Remove temp-sync-svc from Domain Admins and disable the account, the way Week 2 disabled a scheduled task instead of deleting it. Then report its Enabled state.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the account's Enabled state after containment" placeholder="True or False" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{false}" data-accept="disabled">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<ul>
<li><code>Remove-ADGroupMember -Identity "Domain Admins" -Members "temp-sync-svc" -Confirm:$false</code></li>
<li><code>Disable-ADAccount -Identity "temp-sync-svc"</code></li>
<li><code>Get-ADUser "temp-sync-svc" -Properties Enabled | Select-Object Enabled</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>False</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Disabling rather than deleting keeps the account, its group history, and the timeline of both changes intact as evidence, the same reasoning Week 2 used for a scheduled task. Whoever investigates further still has everything they need to find out how this account got created and escalated in the first place.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kci-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Recall · INC-1202 · Critical</span>
<p><strong>Task:</strong> Which of the seven Cyber Kill Chain stages does this entire case belong to?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the kill chain stage of this case" placeholder="a stage name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{installation}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Both paths this week did the same job: making a foothold survive. That job has a name, and it's this week's title.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Installation</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Two different techniques, two different events, one stage. Both were about the same thing: making sure losing one foothold didn't mean losing access for good. Next week picks up what an attacker does once that entrenched access needs to talk to them.</p>
</div>
</div>
</div>
</div>

### Why It Matters

Nothing you created this week was inherently suspicious. A new account and a group membership change are things your own IT team does every week. What turned both into a finding was the one thing neither had: a ticket. That's the whole defense against this stage, and it has nothing to do with how cleverly either path was built.
