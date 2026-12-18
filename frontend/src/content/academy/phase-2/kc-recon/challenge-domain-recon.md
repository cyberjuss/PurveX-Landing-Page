<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Account That Asked Too Many Questions</h3>
<p class="ad-brief__ask">Can you tell an attacker mapping your domain apart from a sysadmin doing their job?</p>
<p>An account with no IT role ran six domain-enumeration commands in ninety seconds.</p>
<ul>
<li>Which commands ran, in what order, by whom</li>
<li>What the log proves, and what it never will</li>
</ul>
<p>A documented, correctly classified finding, escalated at the right urgency.<br>You'll need your hosted lab running, with the domain controller reachable. Sysmon is already installed.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 10 solved</span>
</div>

### Generate the Recon Yourself

Before you can hunt this, make a real version of it. Open PowerShell on the domain controller and run these six commands one after another, with no long pause between them.

```powershell
whoami /all
systeminfo
net user
net group "Domain Admins" /domain
nltest /domain_trusts
net view /domain
```

Each one is a real discovery command, and each one now sits in your Sysmon operational log as its own Process Create event (Event ID 1), the same log you read in Week 2's process-tree hunt.

<div class="ad-mission" data-id="kcr-01" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1160 · Medium</span>
<p><strong>Task:</strong> Find the Sysmon event for the <code>net group</code> command you ran against Domain Admins, and read its CommandLine field. Report the exact flag in it that sends the query to a domain controller.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the flag that makes the query domain-wide" placeholder="a flag" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{/domain}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the same query shape from Week 2's process-tree hunt, filtering for the command line instead of a hidden window.</p>
<ul>
<li><code>Get-WinEvent -FilterHashtable @{ LogName = "Microsoft-Windows-Sysmon/Operational"; Id = 1 } | Where-Object { $_.Message -match "Domain Admins" }</code></li>
<li>Read the CommandLine field from the event's raw XML, the same way you read Image and ParentImage in Week 2. The flag you want sits at the end of the line.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>/domain</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Only a domain controller holds domain groups, so on an ordinary workstation <code>net group</code> without <code>/domain</code> just fails. <code>/domain</code> sends the question to a domain controller, which is why it shows up in almost every real recon command line. The command line is logged exactly as typed, the same level of detail that let you read a beacon's address and port in Week 2, now pointed at a discovery command instead of a persistence mechanism.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcr-02" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1160 · Medium</span>
<p><strong>Task:</strong> Read that same event's ParentImage field. What process launched it?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the parent process of the Domain Admins enumeration" placeholder="a process name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{powershell.exe}" data-accept="powershell">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You ran all six commands from the same PowerShell session, so every one of them shares the same parent.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="net.exe|net">That event is <code>net1.exe</code>, which <code>net.exe</code> hands the work to. Read the event whose Image is <code>net.exe</code>.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>powershell.exe</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Six commands from one parent process in under two minutes is a pattern a single <code>net group</code> event never shows on its own. Week 2 taught you to read a parent for how a process got there. Here, the same parent repeated six times in a row is itself part of the evidence.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcr-03" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Hands-on · INC-1160 · Medium</span>
<p><strong>Task:</strong> You just read that event's User field, the account whose session ran the command. Which of the 5 W's does that field answer?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for which of the 5 W's the User field answers" placeholder="one word" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{who}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You already named this field type back in Week 1, when Account Name answered the same question on a 4625.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="what">What is the command itself, which you already read from CommandLine. The User field names a different one of the 5 W's.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Who</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Account Name answered Who on your first 4625 in Week 1, and Sysmon's User field does the same job here. In the ticket ahead, that field is what turns six ordinary-looking commands into a finding, because of exactly whose account it names.</p>
</div>
</div>
</div>
</div>

### Know What the Log Can't Tell You

<div class="ad-mission" data-id="kcr-04" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 02 · Alert Triage · INC-1161 · Medium</span>
<p><strong>SOC Queue · Alert Triage · 11:00 AM</strong><br>The six commands you just ran would look the same in the log no matter who typed them or why. Suppose instead that jordan.ellis, an account in Finance with no IT role, generated this exact pattern.</p>
<p><strong>Task:</strong> Does the Sysmon event for <code>net group "Domain Admins" /domain</code> tell you whether jordan.ellis actually learned who the Domain Admins are? Enter the corresponding letter.<br><strong>A</strong> Yes, the CommandLine field includes the list of names the command returned.<br><strong>B</strong> No, but the next event in the log records the output the command returned.<br><strong>C</strong> No. It proves the command ran and who ran it, but never what the output showed.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for what the Sysmon event does and does not prove" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Look back at the CommandLine you reported in the first mission. It's the command that was typed, not the list that scrolled past on screen afterward.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">The CommandLine you already reported holds only the command itself, with no member names in it anywhere.</div>
<div class="ad-miss" data-guess="b">Windows doesn't log a command's output in any event. The process event records the command and the account, and that's where it stops.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>C. The event proves the command ran, not what it returned</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This is the gap this week's lesson named: <code>net group "Domain Admins" /domain</code> and <code>net group "Finance" /domain</code> produce almost the same CommandLine, even though one hands over your highest-value account list and the other doesn't. You classify this finding by the command and the context around it, never by an output the log was never built to capture.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcr-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 02 · Alert Triage · INC-1161 · Medium</span>
<p><strong>Task:</strong> Name the ATT&CK technique this specific command, <code>net group "Domain Admins" /domain</code>, best matches. Use the <code>T####.###</code> format.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the ATT&CK technique ID" placeholder="T####.###" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{t1087.002}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This is a domain account group query, not a local one, and not a password-based technique.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="t1087.001">That's Local Account Discovery, the kind <code>net user</code> alone would show on this one machine. The <code>/domain</code> flag asks Active Directory instead.</div>
<div class="ad-miss" data-guess="t1110.003|t1558.003">Neither a password guess nor a service-ticket request happened here. This command only asks who belongs to a group.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>T1087.002</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Domain Account Discovery is exactly what this command does: it asks Active Directory who holds a specific role. Naming the technique before you write anything else keeps the rest of the case anchored to what actually happened, not to how alarming it feels.</p>
</div>
</div>
</div>
</div>

### Read the Gap Before the First Command

<div class="ad-mission" data-id="kcr-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Correlation · INC-1162 · High</span>
<p><strong>SOC Analyst · Follow-Up · 11:10 AM</strong><br>You check for a 4624 with an interactive Logon Type (2 at the keyboard, 10 over Remote Desktop) on the domain controller that would explain how jordan.ellis's session got there in the first place, in the few minutes before the first of the six commands ran.</p>
<p><strong>Task:</strong> There is no interactive 4624. What does that absence suggest? Enter the corresponding letter.<br><strong>A</strong> Nothing important, since Sysmon already shows who ran the commands.<br><strong>B</strong> The commands may have come through a remote tool rather than an interactive sign-in.<br><strong>C</strong> That the account signed in with a cached password, which never logs a 4624.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for what the missing 4624 suggests" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think back to Week 2's two-machine timeline. A missing half of an expected sequence is itself evidence, not a logging failure to wave away.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Sysmon shows who ran the commands, but not how that account got onto the machine. A missing logon is a gap worth explaining.</div>
<div class="ad-miss" data-guess="c">Cached sign-ins still log a 4624, as logon type 11. The absence points to a different way in.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. A channel other than interactive sign-in is worth investigating too</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Week 2's two-machine lesson showed that a missing half of a pattern is itself part of the pattern. Six discovery commands with no interactive sign-in to explain their presence on the domain controller is a second finding sitting right next to the first one, not something the first finding already explains.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcr-07" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Correlation · INC-1162 · High</span>
<p><strong>Task:</strong> Of the six commands run, name the one most useful for telling an attacker which other machines exist on the network to move to next. Enter the corresponding letter.<br><strong>A</strong> <code>whoami /all</code><br><strong>B</strong> <code>net view /domain</code><br><strong>C</strong> <code>systeminfo</code></p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for which command maps other machines" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>whoami</code> and <code>systeminfo</code> both describe the one machine you're already on. One of the six commands looks outward instead.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">whoami /all describes the account and its own groups on this one machine, not what else exists on the network.</div>
<div class="ad-miss" data-guess="c">systeminfo describes this one machine in detail, but it doesn't list any other machine on the domain.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. net view /domain</code></p>
</div>
<div>
<span>Why it matters</span>
<p><code>net view /domain</code> lists other machines the domain knows about, which is exactly what an attacker needs before picking a next target. The other two commands describe the box they're already standing on. Telling them apart is what separates "what do I have" from "where do I go next" inside one short burst of commands.</p>
</div>
</div>
</div>
</div>

### Classify and Decide

<div class="ad-mission ad-mission--capstone" data-id="kcr-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 04 · Classification · INC-1163 · High</span>
<p><strong>SOC Lead · Case Review · 11:20 AM</strong><br>jordan.ellis has no IT role, ran six domain-enumeration commands in ninety seconds, and has no 4624 explaining how the session reached the domain controller.</p>
<p><strong>Task:</strong> Classify this case using the full evidence above. Enter the corresponding letter.<br><strong>A</strong> True positive. An account with no business reason ran a burst of enumeration with no logon to explain it.<br><strong>B</strong> False positive. jordan.ellis may have just been curious about the directory.<br><strong>C</strong> Cannot be classified, because the commands' output was never captured.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for classifying the overall case" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You don't need the commands' output to classify this.</p>
<ul>
<li>The account has no IT role.</li>
<li>Six commands ran in a tight cluster, with no logon explaining them.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">Curiosity doesn't explain the missing 4624, and it rarely produces six different enumeration commands in ninety seconds with no pause to read any of them.</div>
<div class="ad-miss" data-guess="c">The earlier ticket already established that the output doesn't need to be known to classify this. The command, account, and timing are the evidence, and all three are already in hand.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>A. True positive</code></p>
</div>
<div>
<span>Why it matters</span>
<p>No single command here was suspicious by itself. The account that ran them, the pace they ran at, and the missing logon together are what make the call, the same way Week 1 taught you that one event rarely tells the whole story on its own.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcr-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 04 · Classification · INC-1163 · High</span>
<p><strong>Task:</strong> Which stage of the Cyber Kill Chain does this finding belong to?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the kill chain stage" placeholder="a stage name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{reconnaissance}" data-accept="recon">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Nothing was created, changed, or exfiltrated yet. Every command so far has only gathered information.</p>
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
<p>This is the earliest and cheapest stage to catch an intrusion at. Nothing has been built, delivered, or installed yet, there's only a foothold being mapped. Catching it here, before Exploitation or Installation, is as good as this kill chain gets for a defender.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="kcr-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 04 · Escalation · INC-1163 · High</span>
<p><strong>Task:</strong> Decide this case's priority and severity, in TRACE's form: a letter and a word.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the priority and severity of the recon finding" placeholder="P#, severity" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{p2, medium}" data-accept="p2,medium|p2 medium">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Weigh this against what's already happened, and what hasn't.</p>
<ul>
<li>This sits earlier in the chain than Week 5's confirmed account takeover.</li>
<li>Nothing has been changed, stolen, or installed yet.</li>
<li>An unexplained foothold mapping the domain is still a real finding, not a routine one.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="p1, critical|p1 critical">P1 suits active, ongoing damage like last week's forwarding rule collecting live mail. This case has no confirmed access to anything beyond the enumeration itself, yet.</div>
<div class="ad-miss" data-guess="p3, low|p3 low">A role mismatch, a tight command cluster, and a missing logon together are more than routine. This earns a closer look sooner than P3's queue.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>P2, Medium</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Reconnaissance alone hasn't changed or stolen anything, so it doesn't carry Week 5's P1 urgency. But an unexplained foothold mapping Domain Admins and other machines is exactly the finding you want surfaced before it becomes Week 9's Exploitation or Week 10's Installation. Catching the chain here is the cheapest place left to break it.</p>
</div>
</div>
</div>
</div>

### Why It Matters

Every command in this case was one your own IT team runs without a second thought. What turned it into a finding was never the commands themselves. It was the account that ran them, how fast they ran, and the sign-in event that should have come first and didn't. That's the whole difficulty of this stage: by the time you can see it at all, it already looks almost exactly like someone doing their job.
