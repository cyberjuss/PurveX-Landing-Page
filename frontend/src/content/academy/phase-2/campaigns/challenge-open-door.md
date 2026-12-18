<div class="ad-brief">
<p class="rd-kicker">Campaign 3 of 4</p>
<h3>The Open Door</h3>
<p class="ad-brief__ask">Can you find the door the attacker walked through and close it?</p>
<p>This intrusion started with a rule that was already open.</p>
<ul>
<li>The rule the attacker used and proof it was used</li>
<li>What they left behind</li>
<li>What they were after</li>
</ul>
<p>By the end, the door is closed and the data is off the share.<br>Most steps check your Phase 1 lab, so keep it running.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 9 solved</span>
</div>

<div class="ad-mission" data-id="zt-01" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exposure Review · Potential T1021.002 SMB/Windows Admin Shares · INC-1067 · High</span>
<h4>Find What It Actually Trusts</h4>
<p><strong>IT Lead · Zero Trust rollout review · 11:00 AM</strong><br>We moved the firm to Zero Trust months ago, but no one has reviewed every rule that predates it. One inbound rule on the domain controller still trusts the entire network, which Zero Trust should have closed months ago. Find it before an attacker does.</p>
<p><strong>Task:</strong> Find the inbound firewall rule on the domain controller left over from before Zero Trust, and report the port it allows.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Find What It Actually Trusts" placeholder="port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{445}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A rule built for the old perimeter model trusts a connection because of where it comes from, not because of who it is. So read the Remote Address on each inbound rule, not just its name.</p>
<ul>
<li>Open Windows Defender Firewall with Advanced Security with Win+R and <code>wf.msc</code>.</li>
<li>Select Inbound Rules and sort by Group to find the PurveX Lab rules.</li>
<li>Read each rule's Protocols and Ports and its Scope. The one with Any as its remote address, on a department file-sharing port, is the one still running on the old assumption.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-NetFirewallRule -Group "PurveX Lab" -Direction Inbound | Get-NetFirewallPortFilter | Select-Object InstanceID, LocalPort</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="3389">That rule was opened for a specific vendor visit, and it belongs to a separate ticket that's already closed. Keep looking for the rule that has no reason to be open at all.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{445}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Port 445 is SMB, the protocol file shares run on. That includes the hidden administrative shares, <code>C$</code> and <code>ADMIN$</code>, which MITRE's T1021.002 (SMB/Windows Admin Shares) describes an attacker reaching with a valid account to act as that account elsewhere on the network. Allowing it from Any source lets every machine on that network reach the domain controller's shares with no further check, the administrative ones included.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="od-02" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exposure Review · Potential T1021.002 SMB/Windows Admin Shares · INC-1067 · High</span>
<h4>Correlate a Network Logon</h4>
<p><strong>IT Lead · Zero Trust rollout review · 11:02 AM</strong><br>The Security log shows a successful sign-in from another machine. Classify what the event proves before describing the firewall rule as actively used.</p>
<p><strong>Task:</strong> Find a successful 4624 event from a source other than the domain controller and report its Logon Type.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the successful logon's Logon Type" placeholder="Logon Type" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{3}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Logon Type 3 identifies a network logon. Event 4624 does not record the destination port, so it cannot by itself prove this was SMB traffic or that this rule matched.</p>
<ul>
<li>Open Event Viewer, Windows Logs → Security, and filter for Event ID 4624.</li>
<li>Read the Logon Type field in the General tab. Type 3 is Network: a connection from somewhere else, not an interactive sign-in at the keyboard.</li>
<li>Read the Source Network Address, which should not be the domain controller's own IP.</li>
<li>To attribute activity to SMB, correlate with successful file-share auditing (for example, event 5140) or approved firewall/network telemetry that identifies the destination port.</li>
</ul>
<p>On a self-hosted lab with only one machine, nothing will generate this traffic. In that case, read the rule's Scope instead and answer from what Type 3 means by definition.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="2|10">Type 2 is an interactive sign-in at the keyboard, and Type 10 is Remote Desktop. A Type 3 event identifies a network logon, but check the event's fields before assigning it to a particular service or port.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{3}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Logon Type 3 confirms a network sign-in from another machine, but event 4624 does not identify the destination port or prove that this SMB rule matched. Correlate it with file-share auditing or firewall/network telemetry before claiming port 445 was used. Keep the exposure finding and the activity finding separate in your notes.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="zt-02" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exposure Review · Potential T1021.002 SMB/Windows Admin Shares · INC-1067 · High</span>
<h4>Scope SMB Access</h4>
<p><strong>IT Lead · Zero Trust rollout review · 11:05 AM</strong><br>This training pod's approved file-share clients are on the local subnet. Keep SMB available to those clients, but remove the rule's unnecessary access from other networks.</p>
<p><strong>Task:</strong> Restrict the legacy inbound SMB rule to the local IPv4 subnet without disabling it, then report the port.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close It" placeholder="port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{445}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Keep the rule enabled and narrow who it lets in. In a real network, list every subnet that needs the shares first, because clients are rarely all on one.</p>
<ul>
<li>Open Windows Defender Firewall with Advanced Security with Win+R and <code>wf.msc</code>.</li>
<li>Open the rule's Scope tab and set Remote IP addresses to the local IPv4 subnet. Leave its action, direction, port, and enabled state unchanged.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li>Run <code>Set-NetFirewallRule -DisplayName "PurveX Legacy - Internal File Access" -RemoteAddress LocalSubnet4</code>.</li>
<li>Verify the result with <code>Get-NetFirewallRule -DisplayName "PurveX Legacy - Internal File Access" | Get-NetFirewallAddressFilter</code>. Confirm the rule remains enabled and still allows inbound TCP port 445.</li>
<li>From a local client, confirm the shares still open.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="disabled|false|off">The domain controller still needs SMB for domain clients. Keep the rule enabled and restrict its RemoteAddress scope instead.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{445}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The rule let any network reach SMB on the domain controller. Narrowing it keeps the shares working for local clients and shuts everyone else out. It says nothing about who used it while it was open, so that still needs checking.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="od-04" data-attempts="0">
<span class="ad-mission__num">Stage 2 · Installation · T1053.005 Scheduled Task · INC-1077 · High</span>
<h4>What They Left Behind</h4>
<p><strong>IT Lead · Follow-up · 11:15 AM</strong><br>Now that the door is shut, check whether anyone came through it. Start by finding the scheduled task on the domain controller that nobody on the team created.</p>
<p><strong>Task:</strong> Report its exact name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What They Left Behind" placeholder="task name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{directoryreplicationhelper}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A task built to blend in will have a name that sounds like real AD infrastructure work, so read what it runs, not just what it's called.</p>
<ul>
<li>Open Task Scheduler with Win+R and <code>taskschd.msc</code>.</li>
<li>Open Task Scheduler Library and sort by Name.</li>
<li>Find the task nobody recognizes, then open its Actions tab.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ScheduledTask | Where-Object TaskPath -eq "\" | Select-Object TaskName, State</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="windowsdiagnosticssync|systemindexmaintenance|officetelemetryagent">That task belongs to a different finding that's already closed. Find the one tied to this door instead.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{directoryreplicationhelper}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A name that sounds like real AD infrastructure work is chosen to survive a quick glance at the task list. The only way to catch it is to read what it runs.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="od-05" data-attempts="0">
<span class="ad-mission__num">Stage 3 · Command and Control · Network Evidence · INC-1077 · High</span>
<h4>Close Its Channel</h4>
<p><strong>IT Lead · Follow-up · 11:20 AM</strong><br>The task is not working alone. It is reaching out through an outbound firewall rule.</p>
<p><strong>Task:</strong> Find the outbound Allow rule the task relies on and read its destination. Add a narrow outbound Block rule for that TCP address and port, disable the training Allow rule, then report the blocked destination port.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close Its Channel" placeholder="port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{7777}">Submit</button>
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
<li>Read the Allow rule's destination with <code>Get-NetFirewallRule -DisplayName "Directory Replication Sync" | Get-NetFirewallAddressFilter</code> and its port with <code>Get-NetFirewallRule -DisplayName "Directory Replication Sync" | Get-NetFirewallPortFilter</code>.</li>
<li><code>New-NetFirewallRule -DisplayName "INC-1077 Beacon Block" -Group "PurveX Lab" -Direction Outbound -Action Block -Protocol TCP -RemoteAddress &lt;address&gt; -RemotePort &lt;port&gt; -Profile Domain</code></li>
<li>Disable the redundant allow rule with <code>Get-NetFirewallRule -DisplayName "Directory Replication Sync" | Disable-NetFirewallRule</code>.</li>
<li>Verify it is enabled and outbound with <code>Get-NetFirewallRule -DisplayName "INC-1077 Beacon Block" | Select-Object Enabled, Direction, Action</code>. Check the destination with <code>Get-NetFirewallRule -DisplayName "INC-1077 Beacon Block" | Get-NetFirewallAddressFilter</code> and the port with <code>Get-NetFirewallRule -DisplayName "INC-1077 Beacon Block" | Get-NetFirewallPortFilter</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{7777}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Each of the first three campaigns plants a task that attempts an outbound TCP connection to a different destination. What you have proves an attempt and a port, not a working command channel. Keep that distinction in your case notes while you connect the task, the rule and the staged file.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="od-06" data-attempts="0">
<span class="ad-mission__num">Stage 4 · Actions on Objectives · T1074.001 Local Data Staging · INC-1078 · High</span>
<h4>Find What They Were After</h4>
<p><strong>IT Lead · Post-incident review · 11:30 AM</strong><br>A file is sitting on the Compliance share with no reason to be there. Compliance does not hold Operations settlement data, and no one on the team placed it there.</p>
<p><strong>Task:</strong> Find the file in <code>C:\PurveX\Shares\Compliance</code> that does not belong there, and report its name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Find What They Were After" placeholder="a file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{ops-batch-export.csv}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Every other file on this share belongs to Compliance's own review work, so look for the one that doesn't fit.</p>
<ul>
<li>Open <code>C:\PurveX\Shares\Compliance</code> in File Explorer.</li>
<li>Read every file name, keeping in mind that Compliance's own files are about KYC reviews.</li>
<li>Find the one named like an Operations export, not a compliance review.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ChildItem C:\PurveX\Shares\Compliance | Select-Object Name, LastWriteTime</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{ops-batch-export.csv}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Staging data on a share where it does not belong is a deliberate choice. No one reviews a department's files looking for data that is not theirs, so it remains unnoticed until someone checks every file against what the share is intended for.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="od-07" data-attempts="0">
<span class="ad-mission__num">Stage 4 · Actions on Objectives · T1074.001 Local Data Staging · INC-1078 · High</span>
<h4>Take It Off the Share</h4>
<p><strong>IT Lead · Post-incident review · 11:35 AM</strong><br>Move the file somewhere it can still be reviewed without sitting exposed.</p>
<p><strong>Task:</strong> Move the staged file from <code>C:\PurveX\Shares\Compliance</code> to <code>C:\PurveX\Quarantine</code>, then report the folder it is in now.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Take It Off the Share" placeholder="a folder name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{quarantine}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Moving the file keeps it as evidence, whereas deleting it would destroy something the review still needs.</p>
<ul>
<li>On the domain controller, open PowerShell and change to <code>C:\PurveX\Shares\Compliance</code>.</li>
<li>Move the file with <code>Move-Item ops-batch-export.csv C:\PurveX\Quarantine</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Quarantine}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Because the channel was closed before this chain got any further, the file was found still staged rather than already gone.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="od-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 5 · Write-Up · Medium</span>
<h4>No Delivery and No Problem</h4>
<p><strong>SOC Lead · Final write-up · 11:45 AM</strong><br>This campaign never had a Delivery stage. No file or email arrived, and there was nothing to hash.<br><strong>A</strong> That means the Kill Chain model doesn't apply to an intrusion that starts inside.<br><strong>B</strong> This must be a false positive, since every real intrusion involves Delivery.<br><strong>C</strong> An attacker already inside doesn't need to deliver anything, because the open rule was the way in.</p>
<p><strong>Task:</strong> Select the explanation that fits, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for No Delivery and No Problem" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Each stage of the model describes something that happens in a typical intrusion, not something that has to happen in every one.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">The model still applies. This campaign compresses some of its stages, in the same way a credential-only attack folds Delivery into Exploitation.</div>
<div class="ad-miss" data-guess="b">An intrusion with real planted persistence and a real exfiltration attempt isn't a false positive just because one stage looks different.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{c}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The Cyber Kill Chain describes a typical sequence, not a checklist every attacker has to complete. A misconfigured trust boundary can let an attacker skip Weaponization and Delivery entirely, because being inside the network already accomplished what those stages exist to achieve.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="od-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 6 · Write-Up · Medium</span>
<h4>Three Campaigns and One Rule That Would Have Stopped Them All</h4>
<p><strong>SOC Lead · Quarterly summary · 2:00 PM</strong><br>This phase's three campaigns used three different ways in: a wide password spray, a phishing attachment and a forgotten firewall rule. In each, a scheduled task attempted an outbound TCP connection to an unapproved destination.</p>
<p><strong>Task:</strong> What centrally managed policy would deny those observed connections unless each destination was explicitly approved? Name the control, regardless of how each attacker got in.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Three Campaigns and One Rule That Would Have Stopped Them All" placeholder="a few words" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{outbound firewall restriction}" data-accept="restrict outbound traffic|outbound firewall|outbound firewall rules|egress firewall|outbound allowlisting|egress allowlisting|deny outbound by default|default deny outbound traffic|egress filtering|egress filter|outbound filtering|outbound allowlist|outbound allow list|egress allowlist|default deny outbound|default deny egress|block outbound by default">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Focus on the outbound attempts common to the three campaigns. Which network policy denies traffic that has not been explicitly approved?</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{outbound firewall restriction}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>All three tasks tried to reach an address nobody had approved. An outbound allowlist, often called egress filtering, blocks that by default, however the attacker got in. Before switching it on, list what the domain controller genuinely needs to reach, or the rule breaks real services.</p>
</div>
</div>
</div>
</div>
