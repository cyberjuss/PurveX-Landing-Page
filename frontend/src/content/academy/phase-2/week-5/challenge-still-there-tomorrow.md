<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Still There Tomorrow</h3>
<p class="ad-brief__ask">Can you find what the attacker left behind so they could come back, and take away the part that gives them admin rights?</p>
<p>Last week's sign-in proved someone had a working password. Riley Grant assumes they used it to set up a way back before anyone noticed, and wants the domain controller checked for anything that runs on its own or holds rights it should not.</p>
<ul>
<li>A task that does not belong</li>
<li>How often it runs, with what rights, and what starts it</li>
<li>A privilege granted with no paperwork</li>
</ul>
<p>An Installation finding with the privilege already removed and the task kept for next week's work.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="ins-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · Scheduled Tasks · High · PowerShell · INC-1075</span>
<h4>Not Office's Task</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:00 AM</strong><br>"PurveX doesn't run Office on the domain controller. If there's a task here named after Office, it's lying about something."</p>
<p><strong>Task:</strong> List the tasks outside the Microsoft folder and find the one named after Office.<br>Report its name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Not Office's Task" placeholder="a task name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{OfficeTelemetryAgent}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Run the first Get-ScheduledTask command in Tools You'll Use and read the TaskName column.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="windowsdiagnosticssync|systemindexmaintenance">That one is suspicious too, but it borrows Windows' name. Riley asked for the one named after Office.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{OfficeTelemetryAgent}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>OfficeTelemetryAgent sounds like part of Microsoft 365, and on a workstation it might pass. On a domain controller with no Office installed it has no reason to exist. Notice how you found it: not by searching for "malware", but by asking what belongs on this server and seeing what does not fit.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="ins-02" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · Scheduled Tasks · High · PowerShell · INC-1075</span>
<h4>How Often Does It Come Back?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:15 AM</strong><br>"If we kill its process, how long before it's back?"</p>
<p><strong>Task:</strong> Read the task's trigger and its repetition interval.<br>Report the interval in minutes.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for How Often Does It Come Back?" placeholder="a number of minutes" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{15}" data-accept="pt15m|15m|15min|15minutes|fifteen">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the second command in Tools You'll Use with the task's name. PT15M would mean 15 minutes.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="#">Read the Every column. The number between PT and M is the minutes.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{15}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Every 15 minutes, forever, with no end date. Killing the PowerShell process buys at most a quarter of an hour. That is why you contain the task itself, not what it starts, and why the interval goes in the report: anyone searching the network logs now knows the rhythm to look for.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="ins-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Scheduled Tasks · High · PowerShell · INC-1075</span>
<h4>With What Rights?</h4>
<p><strong>Alex Rivera · IT · 8:30 AM</strong><br>"Telemetry uploads run as a limited user on every machine I've ever managed. What does this one run as?"</p>
<p><strong>Task:</strong> Read the task's principal.<br>Report its RunLevel.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for With What Rights?" placeholder="a RunLevel" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{highest}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The last line of the second command shows UserId and RunLevel. A RunLevel is either Limited or Highest.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="limited">Read the RunLevel again for this task, not a different one.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{highest}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Highest means it runs with full administrator rights on the domain controller. Today the task only tests a connection, but whoever controls what it runs can change that to anything, with those rights, every 15 minutes. A name that lies, a hidden window, an outside address and admin rights: four traits together, on a task nobody in IT recognises.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="ins-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · Process Chains · Medium · Sysmon · INC-1075</span>
<h4>What Starts It?</h4>
<p><strong>Marcus Lee · Threat Intel · 8:45 AM</strong><br>"I want a hunt query for every other server. If I search Sysmon for PowerShell with this parent, I'll find copies even if they're named something else."</p>
<p><strong>Task:</strong> Find a Sysmon process event (ID 1) for the task's PowerShell, the one with 203.0.113.91 in its command line.<br>Report the ParentImage file name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What Starts It?" placeholder="a program name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{svchost.exe}" data-accept="svchost">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Sysmon command in Tools You'll Use. The ParentImage line is a full path. Report just the file name at the end.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="powershell.exe|powershell">That is the Image, the program that ran. Read the ParentImage, the one that started it.</div>
<div class="ad-miss" data-guess="taskeng.exe|taskhostw.exe|taskhost.exe">Read the ParentImage on your own event. On this Windows Server, Task Scheduler runs inside a different process.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{svchost.exe}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Task Scheduler runs inside svchost.exe, so svchost starting a hidden PowerShell with an outside address is the signature Marcus can hunt for everywhere, whatever the task is called. That is the value of a process chain: it describes behaviour, which an attacker cannot rename the way they rename a task.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="ins-05" data-attempts="0">
<span class="ad-mission__num">Ticket 05 · Apply it · Account Manipulation · Critical · Active Directory · INC-1070</span>
<h4>A Grant With No Paperwork</h4>
<p><strong>Devon Brooks · Compliance · 9:00 AM</strong><br>"Our quarterly review shows Server Admins grew this week. Every grant needs a change ticket. One of these doesn't have one."</p>
<p><strong>Task:</strong> List the members of Server Admins with their Descriptions and find the grant that has no change ticket.<br>Report the account name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for A Grant With No Paperwork" placeholder="a username" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{ezra.lund}" data-accept="ezra|lund">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Get-ADGroupMember command in Tools You'll Use. Read each Description for when the access was added and whether anything approved it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="theo.walsh|theo|walsh">His access is a problem too, but it is old, left over from a previous role. Devon is asking about the grant made this week.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{ezra.lund}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>ezra.lund is an IT Support Specialist, added to Server Admins this week, with no change ticket or HR record. The timing matches the intrusion, the role does not need it, and nobody approved it. That is Account Manipulation, persistence that needs nothing on disk: if the attacker has this account's password, they have server admin rights for as long as nobody looks.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="ins-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 06 · Apply it · Windows Events · Medium · Event Viewer · INC-1070</span>
<h4>Who Made the Change?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:15 AM</strong><br>"The membership tells us what. The domain controller's Security log tells us who added it. Server Admins is a global security group."</p>
<p><strong>Task:</strong> Work out which event ID records a member being added to a global security group.<br>Report the event ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Who Made the Change?" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4728}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Accounts That Stay lists one event for each group scope.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4732">That is for local groups. Server Admins is global.</div>
<div class="ad-miss" data-guess="4756">That is for universal groups. Server Admins is global.</div>
<div class="ad-miss" data-guess="4720">That records a new account. ezra.lund already existed. Only the membership is new.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4728}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>4728 names both the member added and the account that added them. In a real investigation, that second name is the link back to the initial access. If it is the account that signed in after the spray, you can now draw a line from Exploitation to Installation, which is the whole point of mapping a case to the kill chain.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="ins-07" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 07 · Apply it · ATT&amp;CK · Medium · MITRE ATT&amp;CK · INC-1075</span>
<h4>Name the Task</h4>
<p><strong>Marcus Lee · Threat Intel · 9:25 AM</strong><br>"For the hunt write-up: which ATT&amp;CK sub-technique is OfficeTelemetryAgent?"</p>
<p><strong>Task:</strong> Find the sub-technique for persistence through a Windows scheduled task.<br>Report its ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Name the Task" placeholder="a technique ID like T1234.001" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1053.005}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Persistence has a table of persistence places with their IDs.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1053">That is the parent, Scheduled Task/Job. Report the sub-technique for Windows scheduled tasks.</div>
<div class="ad-miss" data-guess="T1543.003">That is a Windows service. This is a scheduled task.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1053.005}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>T1053.005, Scheduled Task. ATT&amp;CK lists it under Execution and Privilege Escalation as well as Persistence, because one task does all three: it runs code, it can run it as an administrator, and it keeps running it. Naming it with its ID lets Marcus pull every detection the community has written for it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="ins-08" data-attempts="0">
<span class="ad-mission__num">Ticket 08 · Stretch · Containment · Active Directory · INC-1070</span>
<h4>Take Back the Keys</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:40 AM</strong><br>"Ezra's on leave and IT has no record of the request. Pull the privilege now and we'll ask questions when he's back. Leave the account itself alone, we need its history. And leave the task running for now, Marcus wants to watch where it calls next week."</p>
<p><strong>Task:</strong> Remove ezra.lund from Server Admins without disabling or deleting the account. Then find the ATT&amp;CK technique for adding an account to a privileged group.<br>Report its ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Take Back the Keys" placeholder="a technique ID like T1234" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1098}" data-accept="T1098.007">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Remove-ADGroupMember command in Tools You'll Use. The technique is named in Accounts That Stay. It is the one for changing an account that already exists.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1136|T1136.002">That is Create Account. ezra.lund already existed. Only its rights changed.</div>
<div class="ad-miss" data-guess="T1053.005">That is the task. Riley wants the technique for the group grant.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1098}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Account Manipulation, T1098. Removing the membership takes away the admin rights at once and can be undone in seconds if Ezra turns out to have a good reason. The account and its history stay for the investigation. You have now contained one of the two ways back in, and kept the other under watch on purpose, which is a decision a lead makes, not an accident.</p>
</div>
<div>
<span>What to do</span>
<p>Note in the ticket that the task is left running on Riley's instruction. Next week is about what it calls and how to cut that connection.</p>
</div>
</div>
</div>
</div>
