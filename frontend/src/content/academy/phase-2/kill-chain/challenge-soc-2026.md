<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Case the AI Already Built</h3>
<p class="ad-brief__ask">Can you check an AI-built case instead of just signing off on it?</p>
<p>The SIEM's own AI assistant has already grouped three alerts into one case and drafted a summary.</p>
<ul>
<li>What the summary actually proves, and what it only asserts</li>
<li>Where this case sits in the kill chain</li>
</ul>
<p>A verified call, not a rubber stamp.<br>This is sample case data, not evidence from your own lab.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 5 solved</span>
</div>

### Read the Case the Assistant Built

<div class="ad-mission" data-id="kc6-01" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">SIEM Case · AI-Correlated · INC-1151 · High</span>
<p><strong>AI Case Summary · 2:14 AM</strong><br>"Likely account compromise on corey.lane. Recommend disabling the account." Three raw alerts sit underneath that summary: a sign-in from a location with no travel request on file, four minutes after a Microsoft Authenticator push corey.lane later says he never saw; a self-service password reset completed two minutes after that sign-in; and a new inbox rule, created one minute later, forwarding all mail to an external address.</p>
<p><strong>Task:</strong> Classify this case using the evidence under the summary, not the summary's own wording. Enter the corresponding letter.<br><strong>A</strong> False positive. Employees travel and reset their own passwords all the time.<br><strong>B</strong> True positive. The denied push and the missing travel request rule out an innocent explanation for the sign-in, and everything after it follows from that sign-in.<br><strong>C</strong> Cannot be classified from a summary, only from the original raw alerts, so the case is closed as inconclusive.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for classifying the case" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Week 1's overnight-change ticket warned you a routine-looking event can still be innocent.</p>
<ul>
<li>Travel and password resets are routine on their own.</li>
<li>You were given the raw alerts underneath the summary, not just the summary. Use them.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">A denied MFA push and no matching travel request are exactly the kind of evidence that rules out the innocent explanation. This isn't a routine reset standing alone.</div>
<div class="ad-miss" data-guess="c">You weren't handed only a summary. The three raw alerts underneath it were given to you in the ticket, and they're enough to classify this.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. True positive</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The AI's summary and your own classification happen to agree here, but you didn't take its word for it. You checked the raw alerts it correlated, the same way the AI lesson this week asked you to check a drafted query against TRACE instead of running it blind.</p>
</div>
</div>
</div>
</div>

### Find What the Summary Didn't Prove

<div class="ad-mission" data-id="kc6-02" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">SIEM Case · AI-Correlated · INC-1152 · High</span>
<p><strong>Task:</strong> The AI's one-line summary named the account and recommended disabling it. Which single fact, present in the raw alerts but absent from that one-line summary, is what actually rules out an innocent explanation for the sign-in? Answer in three words or fewer.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the fact missing from the summary" placeholder="a short phrase" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{denied mfa push}" data-accept="the denied push|denied push|denied authenticator push|no travel request|missing travel request">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The summary names the account and makes a recommendation.</p>
<ul>
<li>It doesn't repeat the detail about the MFA push, or the detail about travel.</li>
<li>Both of those are what actually justify the recommendation.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>The denied MFA push (or the missing travel request)</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A one-line summary is a starting point, not a closed case. Either of these details, read straight out of the raw alerts, is what turns "someone signed in somewhere unusual" into a confirmed compromise. A summary that skips them still reads as confident. Confidence in the writing was never the same thing as evidence in the finding.</p>
</div>
</div>
</div>
</div>

### Place It in the Chain

<div class="ad-mission" data-id="kc6-03" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">SIEM Case · AI-Correlated · INC-1153 · High</span>
<p><strong>Task:</strong> The case ends with a new inbox rule silently forwarding every message to an address outside the company. Which Cyber Kill Chain stage does that forwarding rule place this case in? Enter the corresponding letter.<br><strong>A</strong> Exploitation, since the sign-in is what let the attacker in.<br><strong>B</strong> Installation, since the forwarding rule is how the attacker keeps access.<br><strong>C</strong> Actions on Objectives, since the attacker is now collecting the mail they came for.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the kill chain stage of the forwarding rule" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Weigh each alert by what it actually did.</p>
<ul>
<li>The sign-in got the attacker in.</li>
<li>The password reset kept corey.lane locked out while they worked.</li>
<li>Neither of those is what they actually came for.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">The sign-in is Exploitation, but the question asks about the forwarding rule specifically, which happens after the attacker is already in.</div>
<div class="ad-miss" data-guess="b">The password reset keeping corey.lane locked out is closer to Installation. The forwarding rule's job is collecting mail going forward, which is a different stage.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>C. Actions on Objectives</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A business email compromise case usually chains three stages in a few minutes: Exploitation gets the attacker in, Installation keeps corey.lane out of his own account, and the forwarding rule is Actions on Objectives, quietly collecting every message that lands in that inbox from now on. Placing each alert at its own stage is what tells you the chain isn't finished until all three are undone, not just the first one.</p>
</div>
</div>
</div>
</div>

### Decide

<div class="ad-mission ad-mission--capstone" data-id="kc6-04" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">SIEM Case · Escalation · INC-1154 · High</span>
<p><strong>Task:</strong> You've confirmed the compromise and placed all three alerts in the chain. Decide this case's priority and severity, in the same form TRACE's Escalation step used: a letter and a word.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the case's priority and severity" placeholder="P#, severity" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{p1, critical}" data-accept="p1,critical|p1 critical">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Weigh this against Week 4's own escalation example.</p>
<ul>
<li>Week 4's scheduled-task detection was a confirmed foothold sitting still, which earned P2, High.</li>
<li>This case has a confirmed compromise with an active forwarding rule still collecting mail right now.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="p2, high|p2 high">P2 suited a foothold that was just sitting there. This one has data actively leaving the company right now, every minute the rule stays in place.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>P1, Critical</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An active breach with ongoing data exposure is exactly what P1 is reserved for. Disabling the account stops the sign-in from being reused, but it doesn't remove a forwarding rule that's already in place, so the rule itself still needs to be found and deleted before this case is actually closed.</p>
</div>
</div>
</div>
</div>

### Decide and Document

<div class="ad-mission" data-id="kc6-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">SIEM Case · Handoff · INC-1154 · Critical</span>
<p><strong>Task:</strong> You've classified this case, placed all three alerts, and escalated it P1, Critical. Walk through what happens next.</p>
<div class="ad-branch" data-id="kc6-05" data-missed="0">

<div class="ad-branch__node is-active" data-node="start">
<p>The escalation is logged. What do you do with the rest of your shift?</p>
<div class="ad-branch__choices">
<button type="button" class="ad-branch__choice" data-goto="closed-too-soon">Close the ticket. Tier 2 has the P1, so your part of this is done.</button>
<button type="button" class="ad-branch__choice" data-goto="disabled-too-fast">Disable corey.lane's account yourself right now, then move to the next alert.</button>
<button type="button" class="ad-branch__choice" data-goto="end-good" data-best="true">Document the case with the 5 W's and the evidence trail, then hand off to Tier 2.</button>
</div>
</div>

<div class="ad-branch__node ad-branch__node--consequence" data-node="closed-too-soon">
<p>Tier 2 picks up a P1 with no write-up behind it. They have the three raw alerts, but not your classification, your reasoning for Actions on Objectives, or the exact timestamp the forwarding rule appeared. They have to re-run the investigation you already finished before they can act on it.</p>
<button type="button" class="ad-branch__retry" data-goto="start">Go back and decide again</button>
</div>

<div class="ad-branch__node ad-branch__node--consequence" data-node="disabled-too-fast">
<p>Disabling the account is the right instinct eventually, but not as the only record of this case. The forwarding rule is still in place and still collecting mail, and nothing you just did stops it. Without a write-up, whoever checks for that rule next has to rediscover it from scratch, and in the meantime it's still running.</p>
<button type="button" class="ad-branch__retry" data-goto="start">Go back and decide again</button>
</div>

<div class="ad-branch__node ad-branch__node--end ad-branch__node--good" data-node="end-good">
<p>Deciding P1, Critical was only half the method. The write-up is what makes the decision usable by anyone other than you: the 5 W's, the three alerts in order, the kill chain stage each one sits at, and the one thing still outstanding, the forwarding rule itself, which still needs finding and removing. Tier 2 can act on that in seconds. An investigation that ends in your own head, even a correctly classified one, helped nobody.</p>
</div>

</div>
</div>

### Why It Matters

Every piece of this case was real: the account, the denied push, the reset, the rule. What made it worth five missions instead of one glance was that none of it came pre-verified, even with an AI assistant handing you a confident one-line summary. That's the habit this whole phase has been building toward, and it's the one that doesn't go away no matter how good the SIEM's AI gets.
