<div class="ad-brief">
<p class="rd-kicker">Campaign 1 of 4</p>
<h3>The Credential Campaign</h3>
<p class="ad-brief__ask">Can you work a password attack from start to finish as one operation?</p>
<p>Someone has been guessing and stealing passwords, with no malware at all.</p>
<ul>
<li>How many accounts were sprayed and which one got through</li>
<li>What the attacker did with it</li>
<li>What they left running</li>
</ul>
<p>By the end, the intrusion is closed and a detection is written for next time.<br>Most steps check your Phase 1 lab, so keep it running.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 12 solved</span>
</div>

<div class="ad-mission" data-id="sl-01" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exploitation · T1110.003 Password Spraying · INC-1072 · Medium</span>
<h4>Count the Spray</h4>
<p><strong>IT Lead · Log review · 10:00 AM</strong><br>A burst of failed sign-ins is sitting in the Security log, each against a different account. One failed login is a typo; this many, spread across accounts in minutes, is a pattern someone is driving. Get the actual count before we call it an attack.</p>
<p><strong>Task:</strong> In the Security log, find the burst of failed sign-ins (event 4625) and count the accounts that failed exactly once with a wrong password (Sub Status <code>0xC000006A</code>). One account in the same burst failed again and again; leave it out, because it gets its own step.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Count the Spray" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{6}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A spray and a brute force look alike until you check one thing: is it one account failing many times, or many accounts failing once each?</p>
<ul>
<li>Open Event Viewer, Windows Logs → Security.</li>
<li>Right-click Security and choose Filter Current Log, then filter by Event ID 4625.</li>
<li>Sort by time and find the burst, every one landing within a few seconds of the last.</li>
<li>Open each one and read Account For Which Logon Failed and its Sub Status. Count the names that appear once with <code>0xC000006A</code>.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} | Where-Object Message -match '0xC000006A' | Group-Object { $_.Properties[5].Value } | Select-Object Name, Count</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="7">That counts the account that failed several times in a row. It was hammered, not sprayed. Count only the accounts that failed once.</div>
<div class="ad-miss" data-guess="10|11">That includes the made-up usernames, which fail with <code>0xC0000064</code> because the account doesn't exist. Count only wrong passwords on real accounts.</div>
<div class="ad-miss" data-guess="1">That would mean many attempts against one account, which is a brute force. Count the distinct accounts in the burst instead.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{6}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>One password tried once against each of six different accounts is a spray, not a brute force. MITRE catalogs this exact pattern as T1110.003, Password Spraying, under the Credential Access tactic. In Cyber Kill Chain terms, it's Exploitation, because it's an attempt to turn a guess into a way in.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="sl-02" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exploitation · T1110.003 Password Spraying · INC-1072 · Medium</span>
<h4>The One That Got Through</h4>
<p><strong>IT Lead · Log review · 10:05 AM</strong><br>Most of what's worth flagging in a log is a failure. This time, though, read past the failures.</p>
<p><strong>Task:</strong> Find the account in the Security log that signed in successfully (event 4624) with no failed attempt in front of it at all, and name it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The One That Got Through" placeholder="an account name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{svc-night-index}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Every other account in this log either failed outright or failed before it succeeded. Look for the one that did neither.</p>
<ul>
<li>Filter the Security log for event 4624 (successful logon).</li>
<li>For each success, check whether a 4625 for the same account appears right before it.</li>
<li>One success has no failure anywhere near it, so read its Account Name.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="petra.lindqvist">Any success on that account comes after a string of failures and a lockout. Find the account whose success has nothing in front of it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{svc-night-index}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A clean, unexplained success is easy to skip past, because nothing about it looks like an attack. It still deserves a look. A service account signing in outside its normal job, with no failures around it at all, is what a correct password in the wrong hands looks like.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="sl-03" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exploitation · T1110.003 Password Spraying · INC-1072 · Medium</span>
<h4>Unlock the Real Lockout</h4>
<p><strong>IT Lead · Log review · 10:10 AM</strong><br>One account's run of failures ends differently from the others. Instead of just a string of failed attempts, it ends in an actual lockout.</p>
<p><strong>Task:</strong> Find the account event 4740 (account lockout) names and confirm it is still locked. Unlock it, then report its name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Unlock the Real Lockout" placeholder="an account name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{petra.lindqvist}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Unlocking the account is part of the task, so do it before you answer.</p>
<ul>
<li>Filter the Security log for event 4740 and read the Account That Was Locked Out.</li>
<li>Open Active Directory Users and Computers and confirm the account shows as locked on its Account tab.</li>
<li>Tick "Unlock account" and apply, or run <code>Unlock-ADAccount -Identity &lt;account&gt;</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="svc-night-index">That account signed in cleanly. Read event 4740 to find the one that was actually locked out.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{petra.lindqvist}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A string of failures that ends in a real lockout is the clearest signal in the whole log, and unlocking the account is the fix for right now. The next question is which account got in quietly.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-06" data-attempts="0">
<span class="ad-mission__num">Stage 2 · Exploitation · T1110.001 Password Guessing · INC-1046 · Critical</span>
<h4>A Second Target</h4>
<p><strong>SIEM Alert · Part 1 of 5 · Automated detection · 2:04 AM</strong><br>ALERT: successful login for alex.rivera at 2:00 AM from workstation WM-WKS07, preceded by multiple failed logons. Severity: high. Where the spray tested the whole firm, this one goes after a single admin account by name.</p>
<p><strong>Task:</strong> Start with the machine. Find <code>WM-WKS07</code> in Active Directory and name the department OU that holds it, as Active Directory writes it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for A Second Target" placeholder="department OU" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{wealthmanagement}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Start with the machine before you read any logs. Its OU is the department folder the computer lives in.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Expand <code>Departments</code> and open the <code>Workstations</code> folder under each department until you find <code>WM-WKS07</code>.</li>
<li>The department folder above that Workstations folder is your answer.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>(Get-ADComputer WM-WKS07).DistinguishedName</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="workstations">Workstations is the folder inside the department. Report the department OU one level above it.</div>
<div class="ad-miss" data-guess="it">Alex works in IT, but this step is about the computer. Find WM-WKS07 and read the folder that holds it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{wealthmanagement}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>WM-WKS07 belongs to Wealth Management, with its client financial data, but Alex works in IT. Before you've read a single log, an IT admin signing in to a Wealth Management PC at 2 AM already needs explaining.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-07" data-attempts="0">
<span class="ad-mission__num">Stage 2 · Exploitation · T1110.001 Password Guessing · INC-1046 · Critical</span>
<h4>Read the Log</h4>
<p><strong>SIEM Alert · Part 2 of 5 · Automated detection · 2:06 AM</strong><br>The SIEM has exported the sign-in events from around the time of the alert, and you'll find the export below.</p>
<pre class="ad-evidence"><code>TIME      EVENT  ACCOUNT       HOST      TYPE  DETAIL
01:58:03  4625   alex.rivera   WM-WKS07  3     0xC000006A  bad password
01:58:05  4625   alex.rivera   WM-WKS07  3     0xC000006A  bad password
01:58:07  4625   alex.rivera   WM-WKS07  3     0xC000006A  bad password
01:58:09  4625   alex.rivera   WM-WKS07  3     0xC000006A  bad password
02:00:41  4624   alex.rivera   WM-WKS07  3     success
02:00:41  4672   alex.rivera   WM-WKS07  -     special privileges assigned
02:03:18  4624   alex.rivera   WM-WKS07  3     success</code></pre>
<p><strong>Task:</strong> Count the failed sign-ins (Event ID 4625) that happen before the first successful sign-in (4624).</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Read the Log" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Event 4625 is a failed sign-in and 4624 is a successful one. You'll only find these events in the export on this page, not in your lab's Security log.</p>
<ul>
<li>Read the export from top to bottom.</li>
<li>Count the 4625 rows that appear before the first 4624.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4625">That's the Event ID itself. Count how many rows carry it before the first success.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Four failures land exactly two seconds apart, and a success follows about two and a half minutes later. That steady spacing points to a script guessing passwords rather than a person retyping one. These are four attempts against one named account, rather than the spray's one attempt against many. That makes this Password Guessing, T1110.001. It belongs to the same Brute Force family, just aimed at one target instead of spread wide.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-08" data-attempts="0">
<span class="ad-mission__num">Stage 2 · Exploitation · T1110.001 Password Guessing · INC-1046 · Critical</span>
<h4>Why the Privileges?</h4>
<p><strong>SIEM Alert · Part 3 of 5 · Automated detection · 2:08 AM</strong><br>Event 4672 in the log shows special privileges being assigned to Alex's new session. Windows logs this event whenever a sign-in receives sensitive privileges, the kind that admin accounts hold.</p>
<p><strong>Task:</strong> Name the group on Alex's account that explains why the session received special privileges.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Why the Privileges?" placeholder="group name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{it-admins}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A department group such as IT Users only grants standard access, so look for the group on Alex's account that grants more.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Right-click the domain and use Find to search for <code>alex.rivera</code>.</li>
<li>Open the account and find the group on Member Of that goes beyond department access.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADPrincipalGroupMembership alex.rivera | Select-Object Name</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="it-users|domain-users">That group only grants standard access. Find the group on Alex's Member Of tab that grants more.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{it-admins}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>As a result, the session that followed the guessing ran with admin-level rights. With a stolen admin login, an attacker can reset passwords and change group memberships, and then cover their tracks.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 2 · Exploitation · T1110.001 Password Guessing · INC-1046 · Critical</span>
<h4>Mistake or Attack?</h4>
<p><strong>SIEM Alert · Part 4 of 5 · Automated detection · 2:10 AM</strong><br>Here is what you have so far: four failed logons two seconds apart, then a success at 2 AM, with an admin account, on a workstation outside IT. Which explanation fits?<br><strong>A</strong> Alex mistyped the password four times.<br><strong>B</strong> Automated password guessing against a real account, which finally worked.<br><strong>C</strong> A scheduled maintenance task using an old credential.<br><strong>D</strong> A clock problem on the domain controller.</p>
<p><strong>Task:</strong> Select the explanation that fits all the evidence, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Mistake or Attack?" placeholder="A, B, C, or D" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Line up the facts. You have steady two-second failures at 2 AM, from an admin account, on a PC in another department.</p>
<p>A person doesn't retry on a steady beat, and a maintenance job doesn't try four wrong passwords before one works.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">People who mistype a password don't retry exactly every two seconds. Compare the times on the 4625 rows.</div>
<div class="ad-miss" data-guess="c">A task with an old password fails on every run, so it wouldn't fail four times and then succeed.</div>
<div class="ad-miss" data-guess="d">A clock problem would show up as Kerberos time errors, but every failure here is 0xC000006A, which means a bad password.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Any one of these facts might have an innocent explanation. Taken together, though, they match automated guessing that eventually succeeded.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="tq-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 2 · Exploitation · T1110.001 Password Guessing · INC-1046 · Critical</span>
<h4>The First Move</h4>
<p><strong>SIEM Alert · Part 5 of 5 · Automated detection · 2:12 AM</strong><br>It is 2:12 AM, and you believe an admin account has been compromised and is in use on a Wealth Management machine. What is the best immediate response?<br><strong>A</strong> Disable alex.rivera, isolate WM-WKS07, preserve the logs, and escalate from a trusted device.<br><strong>B</strong> Wipe and reimage WM-WKS07 right now.<br><strong>C</strong> Email Alex and wait for an answer.<br><strong>D</strong> Clear the failed logon events so the alert stops repeating.</p>
<p><strong>Task:</strong> Select the best immediate response, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Your First Move" placeholder="A, B, C, or D" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Whatever you do first has to stop the session and keep the evidence.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">Wiping the machine now would destroy the evidence before anyone reads it. Contain the account and the machine first.</div>
<div class="ad-miss" data-guess="c">Waiting on an email reply gives the attacker time, and the attacker may even be reading Alex's mail. Contain first.</div>
<div class="ad-miss" data-guess="d">Clearing the log destroys evidence, and Windows records the clearing itself as Event 1102. Contain first.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Disable the account and isolate the endpoint while preserving evidence. Reset the credential from a trusted device and escalate for scope review. Containment does not undo actions taken during the twelve minutes of privileged access.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cp-03" data-attempts="0">
<span class="ad-mission__num">Stage 3 · Installation · T1053.005 Scheduled Task · INC-1069 · High</span>
<h4>What They Left Running</h4>
<p><strong>SOC Queue · Follow-up · 2:40 AM</strong><br>With two accounts compromised, the next question is what the attacker did with that access. Start by finding the scheduled task on the domain controller that nobody on the team created.</p>
<p><strong>Task:</strong> Report its exact name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What They Left Running" placeholder="task name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{systemindexmaintenance}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A task built to blend in will have a name that sounds like routine maintenance, so read what it runs, not just what it's called.</p>
<ul>
<li>Open Task Scheduler with Win+R and <code>taskschd.msc</code>.</li>
<li>Open Task Scheduler Library and sort by Name.</li>
<li>Find the task nobody on the team recognizes, then open its Actions tab.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ScheduledTask | Where-Object TaskPath -eq "\" | Select-Object TaskName, State</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{systemindexmaintenance}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A task that runs on a timer keeps acting without anyone signed in, and it doesn't need the stolen credential again to keep working. That's what makes this kind of Installation (T1053.005, Scheduled Task) dangerous. It survives the very containment step that just locked the account out.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="cp-04" data-attempts="0">
<span class="ad-mission__num">Stage 4 · Command and Control · Network Evidence · INC-1069 · High</span>
<h4>Close Its Channel</h4>
<p><strong>SOC Queue · Follow-up · 2:45 AM</strong><br>The task isn't working alone. It's reaching out through an outbound firewall rule.</p>
<p><strong>Task:</strong> Find the outbound Allow rule the task relies on and read its destination. Add a narrow outbound Block rule for that TCP address and port, disable the training Allow rule, then report the blocked destination port.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close Its Channel" placeholder="port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{8080}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This host allows outbound traffic by default, so disabling an Allow rule alone would not stop the connection. Create an explicit Block rule for the destination and port, then disable the redundant training Allow rule.</p>
<ul>
<li>Open Windows Defender Firewall with Advanced Security with Win+R and <code>wf.msc</code>.</li>
<li>Select Outbound Rules and sort by Group to find the PurveX Lab rules.</li>
<li>Open the training Allow rule and read its Remote Address on the Scope tab and its Remote Port on the Protocols and Ports tab, then add a Block rule for that exact TCP destination.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li>Read the Allow rule's destination with <code>Get-NetFirewallRule -DisplayName "PurveX Update Helper Service" | Get-NetFirewallAddressFilter</code> and its port with <code>Get-NetFirewallRule -DisplayName "PurveX Update Helper Service" | Get-NetFirewallPortFilter</code>.</li>
<li><code>New-NetFirewallRule -DisplayName "INC-1069 Beacon Block" -Group "PurveX Lab" -Direction Outbound -Action Block -Protocol TCP -RemoteAddress &lt;address&gt; -RemotePort &lt;port&gt; -Profile Domain</code></li>
<li>Disable the redundant allow rule with <code>Get-NetFirewallRule -DisplayName "PurveX Update Helper Service" | Disable-NetFirewallRule</code>.</li>
<li>Verify the rule is enabled and outbound with <code>Get-NetFirewallRule -DisplayName "INC-1069 Beacon Block" | Select-Object Enabled, Direction, Action</code>. Check its destination with <code>Get-NetFirewallRule -DisplayName "INC-1069 Beacon Block" | Get-NetFirewallAddressFilter</code> and its port with <code>Get-NetFirewallRule -DisplayName "INC-1069 Beacon Block" | Get-NetFirewallPortFilter</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{8080}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The lab's default outbound action is Allow, so the seeded Allow rule is not what makes this connection possible. The new, destination-specific Block rule is what stops it, while disabling the redundant Allow entry leaves a cleaner record. The task remains in place as evidence until the investigation is complete.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cc-11" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 5 · Detection Engineering · INC-1072 · Medium</span>
<h4>Write the Detection</h4>
<p><strong>Detection Engineering Lead · Post-incident · 11:00 AM</strong><br>The spray worked once, quietly, because nothing was watching for the pattern itself. The only thing being watched was a single account failing over and over. Using the TRACE method from this phase's detection-writing week, write the query that would have caught it.</p>
<p><strong>Task:</strong> Using Security event 4625, write the KQL that counts distinct target accounts per source within a 5-minute window and flags sources touching 5 or more accounts. Type the aggregation line only: the <code>summarize</code> clause.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Write the Detection" placeholder="summarize ..." autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{summarize accountcount = dcount(targetusername) by ipaddress, bin(timegenerated, 5m)}" data-accept="summarize dcount(targetusername) by ipaddress, bin(timegenerated, 5m)|summarize targetedaccounts = dcount(targetusername) by ipaddress, bin(timegenerated, 5m)|summarize accountcount = dcount(targetusername) by bin(timegenerated, 5m), ipaddress|summarize dcount(targetusername) by bin(timegenerated, 5m), ipaddress|summarize targetedaccounts = dcount(targetusername) by bin(timegenerated, 5m), ipaddress">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Walk through TRACE: Technique (password spraying touches many accounts from one source), Reference (4625), Aggregate (count distinct accounts per source per window), Condition (threshold) and Escalation. This step is the Aggregate line.</p>
<ul>
<li><code>summarize</code> starts the aggregation.</li>
<li><code>dcount(TargetUserName)</code> counts distinct accounts touched, not total events.</li>
<li><code>by IpAddress, bin(TimeGenerated, 5m)</code> groups by source and a 5-minute window, so a slow trickle across hours does not falsely match.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="summarize count() by ipaddress, bin(timegenerated, 5m)|summarize count() by ipaddress|summarize count() by targetusername|count()">Counting every event misses the point, because a single account failing 20 times shouldn't trigger this. Count distinct accounts, not total failures.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>summarize AccountCount = dcount(TargetUserName) by IpAddress, bin(TimeGenerated, 5m)</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A spray and a brute force both fill a log with 4625 events. Only counting distinct accounts, rather than total failures, tells them apart.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="cc-12" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 6 · Write-Up · Medium</span>
<h4>Name the Stage That Never Happened</h4>
<p><strong>SOC Lead · Final write-up · 11:30 AM</strong><br>Exploitation twice, then Installation, then Command and Control. That's four confirmed findings, and all of them are closed.</p>
<p><strong>Task:</strong> Name the Cyber Kill Chain stage that comes right after Command and Control, the one this campaign never reached because the channel was closed first.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Name the Stage That Never Happened" placeholder="a stage name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{actions on objectives}" data-accept="actionsonobjectives">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Here are the seven stages in order: Reconnaissance → Weaponization → Delivery → Exploitation → Installation → Command and Control → Actions on Objectives.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="reconnaissance|weaponization|delivery">That stage comes before Exploitation, not after Command and Control. Name the one at the end of the chain.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Actions on Objectives}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Actions on Objectives is where an attacker finally does what they came for, and this campaign was stopped one stage short of it because containment happened within the same hour.</p>
</div>
</div>
</div>
</div>
