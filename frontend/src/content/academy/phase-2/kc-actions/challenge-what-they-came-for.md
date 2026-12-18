<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>What They Came For</h3>
<p class="ad-brief__ask">Can you catch the moment an intrusion finally pays off, and trace it back to where it began?</p>
<p>Client data staged where it doesn't belong, and a reminder of what DCSync actually proved.</p>
<ul>
<li>Data collected and staged, the way an attacker gathers it before it leaves</li>
<li>One case traced back through every stage this phase covered</li>
</ul>
<p>A finding classified, escalated, and traced back to its first sign.<br>You'll need your hosted lab running.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 10 solved</span>
</div>

### Stage the Data Yourself

Open PowerShell and collect some fake client data into one place, the way an attacker gathers what they're after before it ever leaves the network.

```powershell
Set-Content -Path "C:\Users\Public\client_data.csv" -Value "AccountNumber,Balance`n1001,54200`n1002,98100"
Compress-Archive -Path "C:\Users\Public\client_data.csv" -DestinationPath "C:\Users\Public\client_records_backup.zip"
```

<div class="ad-mission" data-id="kca-01" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1220 · High</span>
<p><strong>Task:</strong> Run <code>Get-Item "C:\Users\Public\client_records_backup.zip" | Select-Object Extension</code> and report the Extension field it returns.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the staged archive's extension" placeholder=".something" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{.zip}" data-accept="zip">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You named this in the command that created it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>.zip</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An archive like this sitting in a location with no business reason to hold client data is exactly the shape Local Data Staging leaves: everything gathered into one place, ready to move, before it ever has to leave the network.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kca-02" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Task · INC-1220 · High</span>
<p><strong>Task:</strong> Which ATT&CK technique names an archive like this, staged somewhere with no business reason to hold it, before it ever leaves the network?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the data-staging technique ID" placeholder="T####.###" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{t1074.001}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This week's lesson named this exact technique for data gathered into one place before it goes anywhere.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>T1074.001</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Local Data Staging is the collecting step, which ATT&CK separates from the actual Exfiltration tactic that would move it out. Catching data staged here, before it leaves, is still a chance to stop the rest of this stage from finishing.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kca-03" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Task · INC-1220 · Medium</span>
<p><strong>Task:</strong> Why would an attacker stage data into one archive first, rather than sending each file out the moment they find it? Enter the corresponding letter.<br><strong>A</strong> Compressing the files first is what lets the attacker read them on their side.<br><strong>B</strong> One transfer draws less attention than many small ones, each of which could be noticed.<br><strong>C</strong> Staging lets the attacker wait until people have finished editing the files.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for why an attacker stages data before exfiltrating" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think about how many separate, noticeable actions it would take to move a hundred files out one at a time, versus moving one archive.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">The files are just as readable uncompressed. Ask how many separate, noticeable actions it would take to send a hundred files one at a time.</div>
<div class="ad-miss" data-guess="c">Attackers aren't waiting for edits. They want the data out in as few noticeable actions as possible.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. One transfer draws less attention than many</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Staging trades a hundred small, individually risky actions for one, which is also why a staged archive sitting somewhere unexpected is itself worth catching, even before anything has actually left the network.</p>
</div>
</div>
</div>
</div>

### Revisit DCSync

<div class="ad-mission" data-id="kca-04" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Recall · INC-1221 · High</span>
<p><strong>Task:</strong> In the Keys to the Domain campaign, which event, carrying which specific access right, proved a DCSync request rather than your domain controller's own normal replication traffic?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the event that proved DCSync" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4662}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This is the same event you enabled Directory Service Access auditing to generate, back in that campaign.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>4662</code></p>
</div>
<div>
<span>Why it matters</span>
<p>4662, carrying the Control Access right with the replication properties, requested by anything other than a real domain controller, is what separated a genuine attack from your lab's own ordinary traffic. No malware, no password guessed, just Active Directory's own replication rights, aimed somewhere they didn't belong.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kca-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Recall · INC-1221 · High</span>
<p><strong>Task:</strong> Staging client data and running DCSync are two very different actions. Why do they both belong to this same kill chain stage? Enter the corresponding letter.<br><strong>A</strong> Both need Domain Admin rights before the attacker can run them.<br><strong>B</strong> Both write the same event ID to the Security log.<br><strong>C</strong> Both are what the attacker came for, not a step toward it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for why both belong to the same stage" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Every earlier stage was preparation. These two are both examples of an attacker finally doing the thing all that preparation was for.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>C. Both are what the attacker came for</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The kill chain names a stage by what it accomplishes for the attacker, not by which specific technique gets used. Stealing files and harvesting password hashes look nothing alike in a log, but they're the same move in the story: the payoff every earlier stage existed to set up.</p>
</div>
</div>
</div>
</div>

### Classify and Decide

<div class="ad-mission ad-mission--capstone" data-id="kca-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Classification · INC-1222 · Critical</span>
<p><strong>SOC Lead · Case Review · 4:00 PM</strong><br>The staged archive sits in a public location with no business reason to hold client financial data, and no ticket authorizes its presence there.</p>
<p><strong>Task:</strong> Classify this case. Enter the corresponding letter.<br><strong>A</strong> True positive. Client data staged with no business reason and no ticket has no routine explanation.<br><strong>B</strong> False positive. Backups of client data get made all the time.<br><strong>C</strong> Cannot be classified until the archive is confirmed to have actually left the network.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for classifying the staged client data" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think back to Week 6's Reconnaissance stage.</p>
<ul>
<li>You classified that finding before knowing what its commands returned.</li>
<li>The same logic applies here: staging alone is enough to classify.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">A legitimate backup would have a ticket and a reasonable location behind it. This one has neither.</div>
<div class="ad-miss" data-guess="c">Staged data with no authorization is already classifiable. Waiting for confirmed exfiltration would mean waiting past the point where stopping it was still possible.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>A. True positive</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Catching staged data before it's confirmed to have left the network is still a win. Waiting for proof it already left would mean waiting until the stage is finished instead of catching it while it's still stoppable.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="kca-07" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Escalation · INC-1222 · Critical</span>
<p><strong>Task:</strong> Decide this case's priority and severity, in TRACE's form.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the priority and severity of staged client data" placeholder="P#, severity" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{p1, critical}" data-accept="p1,critical|p1 critical">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Weigh where this sits in the chain.</p>
<ul>
<li>Every earlier escalation was a stage with further stages still ahead of it.</li>
<li>This one is the final stage itself, already in progress.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>P1, Critical</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This is the stage where the cost to the organization is clearest. There's no next stage left to catch it before, which is exactly why every earlier week in this phase was about stopping an intrusion before it ever got here.</p>
</div>
</div>
</div>
</div>

### Trace It Back

<div class="ad-mission ad-mission--capstone" data-id="kca-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Full Chain · INC-1223 · Critical</span>
<p><strong>Task:</strong> Staged client data, at Actions on Objectives, is the last link in a chain. If an intrusion like this one started the way Week 6's case did, which stage caught its very first sign, before anything had been exploited, installed, or called home yet?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the stage that catches the first sign of a chain" placeholder="a stage name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{reconnaissance}" data-accept="recon">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This is the first of the seven stages, and the one you worked all the way back in Week 6.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Reconnaissance</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Every stage you've worked this phase, Reconnaissance through Actions on Objectives, is one chain, not seven unrelated lessons. An account that shouldn't have been enumerating Domain Admins in Week 6 and client data staged with no authorization here are the same story, read at its first page and its last.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kca-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Full Chain · INC-1223 · Critical</span>
<p><strong>Task:</strong> Of the seven stages this phase covered, name the one where a SOC's job shifts from prevention to pure containment and scoping, because there's no next step left to stop.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the stage where the job shifts to containment" placeholder="a stage name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{actions on objectives}" data-accept="actions on objective">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This is this week's own stage, the one you've been working all week.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Actions on Objectives</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Every stage before this one gave you a chance to break the chain before the attacker got what they came for. This one doesn't, which is exactly why the whole rest of this phase was built around catching things earlier rather than relying on catching them here.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="kca-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Handoff · INC-1223 · Critical</span>
<p><strong>Task:</strong> You're closing this case and handing it to whoever reviews it next. Beyond the archive itself, what still needs confirming before this case is fully scoped? Enter the corresponding letter.<br><strong>A</strong> Whether the archive ever left the network<br><strong>B</strong> Which compression tool built the archive<br><strong>C</strong> Whether the archive's name follows the firm's file naming rules</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for what still needs confirming to fully scope this case" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You classified this case from staging alone.</p>
<ul>
<li>That's the same limit the C2 lesson warned about: don't claim more than the evidence proves.</li>
<li>Scoping it fully means answering the one question staging alone can't.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>A. Whether the archive left the network</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Staging alone was enough to classify this as a true positive and escalate it. It isn't enough to say whether this was contained in time or whether it's now a breach that has to be reported. That's the one question this case still owes an answer, the same honest limit this whole week kept drawing around what evidence actually proves.</p>
</div>
</div>
</div>
</div>

### Why It Matters

Seven weeks ago, this phase started with an account asking questions it had no business asking. It ends here, with data staged for an objective that account's first query made possible. Nothing in between was a separate lesson. It was one chain, and the whole point of learning to read each link was catching it somewhere earlier than this.
