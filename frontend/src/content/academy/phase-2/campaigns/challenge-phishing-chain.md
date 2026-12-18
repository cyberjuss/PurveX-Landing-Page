<div class="ad-brief">
<p class="rd-kicker">Campaign 2 of 4</p>
<h3>The Phishing Chain</h3>
<p class="ad-brief__ask">Can you follow a phishing attachment from the first email to what it took?</p>
<p>This time, the way in was a disguised attachment.</p>
<ul>
<li>The disguised file and what it really is</li>
<li>What it planted and where it calls home</li>
<li>What it collected</li>
</ul>
<p>By the end, every stage of the chain is found and closed.<br>Most steps check your Phase 1 lab, so keep it running.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 9 solved</span>
</div>

<div class="ad-mission ad-mission--capstone" data-id="rc-01" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Reconnaissance · T1589 Gather Victim Identity Information · INC-1073 · Low</span>
<h4>Four Names That Were Never Real</h4>
<p><strong>IT Lead · Routine log review · 8:40 AM</strong><br>A run of failed sign-ins is sitting in the Security log, and none of the account names belong to anyone who works here. Names that don't exist in the firm mean someone outside is guessing their way in, not a staff member mistyping a password.</p>
<p><strong>Task:</strong> Find the failed sign-ins (event 4625) whose Sub Status code says the account itself does not exist, not that the password was wrong, and count the distinct fake usernames tried.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Four Names That Were Never Real" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A wrong password and a nonexistent account fail for different reasons, and Windows records which of the two happened.</p>
<ul>
<li>Open Event Viewer, Windows Logs → Security, and filter for Event ID 4625.</li>
<li>Open a few and read the Sub Status code in the Failure Information section.</li>
<li><code>0xC000006A</code> means the account exists and the password was wrong. <code>0xC0000064</code> means the account does not exist at all.</li>
<li>Count the distinct account names behind the <code>0xC0000064</code> rows.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} -MaxEvents 50 | Format-List TimeCreated, Message</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="1|2|3">Keep reading. Someone tried more made-up names than that, working through a short list rather than making a single guess.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Nobody can guess a password for an account that doesn't exist, so these attempts weren't about passwords at all. They were probing for real identities before an attack, which MITRE catalogs under the Reconnaissance tactic as T1589, Gather Victim Identity Information. Because it leaves no victim account to flag, it's easy to miss.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dl-01" data-attempts="0">
<span class="ad-mission__num">Stage 2 · Delivery · T1566.001 Spearphishing Attachment · INC-1074 · Medium</span>
<h4>Find the Disguise</h4>
<p><strong>IT Lead · Mail gateway flag · 8:45 AM</strong><br>The mail gateway flagged an attachment and placed a copy on the Wealth Management share so it can be reviewed before anyone opens it. Windows Explorer hides file extensions by default, and this file is counting on exactly that.</p>
<p><strong>Task:</strong> Find the file in <code>C:\PurveX\Shares\WealthManagement</code> and report its full name, both extensions included.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Find the Disguise" placeholder="a file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{q3_rebalance_summary.pdf.exe}" data-accept="q3 rebalance summary.pdf.exe">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A file name with two extensions is often a program dressed up as a document. Windows goes by the last extension, not the one in the middle of the name.</p>
<ul>
<li>Open File Explorer, go to the View tab, and tick File name extensions if it is not already on.</li>
<li>Open <code>C:\PurveX\Shares\WealthManagement</code> and read every file's full name.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ChildItem C:\PurveX\Shares\WealthManagement | Select-Object Name</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="q3_rebalance_summary.pdf">That stops at the first extension, the one you're meant to see. Report the file's full name, exactly as Windows stores it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Q3_Rebalance_Summary.pdf.exe}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A spearphishing attachment (T1566.001) is the most common way a real intrusion begins. The double extension is one of the oldest tricks there is, and it still works because Explorer hides extensions by default.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="pc-03" data-attempts="0">
<span class="ad-mission__num">Stage 2 · Delivery · T1036.007 Double File Extension · INC-1074 · Medium</span>
<h4>Hash It and Check It</h4>
<p><strong>IT Lead · Mail gateway flag · 8:50 AM</strong><br>Spotting the disguise isn't the same as proving what the file is. Before this goes in a report, hash the file and check that hash against a real reputation database.</p>
<p><strong>Task:</strong> Compute the file's SHA-256 hash, then paste that exact hash into <a href="https://www.virustotal.com/gui/home/search" target="_blank" rel="noopener">VirusTotal's search</a>. Report the first eight characters of the hash.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Hash It and Check It" placeholder="eight characters" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{275a021b}" data-accept="275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The hash is 64 hexadecimal characters. Compare it with what VirusTotal shows, then report the first eight.</p>
<ul>
<li>On the domain controller, open PowerShell and run <code>Get-FileHash "C:\PurveX\Shares\WealthManagement\Q3_Rebalance_Summary.pdf.exe" -Algorithm SHA256</code>.</li>
<li>Copy the Hash value it prints.</li>
<li>Paste that exact value into VirusTotal's search bar and press enter. Read what comes back.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="256|64">That's the size of every SHA-256 hash. Report the first eight characters of this file's hash.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{275a021b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This exact hash is real and already in VirusTotal's database. The file contains the EICAR standard antivirus test string, a 68-byte file that every major engine flags on sight, so the lookup shows real detections rather than "no results." By contrast, a lookup for a freshly built payload often comes back empty, because a brand-new file has no reputation yet. Either answer, flagged or unknown, tells you something real. That is why the disguised extension (T1036.007, Double File Extension) only counts as the first clue. The hash is what proves what the file really is underneath its name.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="pi-01" data-attempts="0">
<span class="ad-mission__num">Stage 3 · Installation · T1053.005 Scheduled Task · INC-1075 · High</span>
<h4>Find What Got Planted</h4>
<p><strong>IT Lead · Follow-up · 9:30 AM</strong><br>Something is now set to run on the domain controller by itself, with nobody at the keyboard, and nobody on the team scheduled it.</p>
<p><strong>Task:</strong> Find the scheduled task nobody on the team created, and report its exact name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Find What Got Planted" placeholder="task name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{officetelemetryagent}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A task built to blend in will have a name that sounds like routine Office activity, so read what it runs, not just what it's called.</p>
<ul>
<li>Open Task Scheduler with Win+R and <code>taskschd.msc</code>.</li>
<li>Open Task Scheduler Library and sort by Name.</li>
<li>Find the task nobody recognizes, then open its Actions tab to see what it runs.</li>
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
<p class="ad-flag__code"><code>GTF{officetelemetryagent}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Installation is what turns a single opened attachment into lasting access. A task that runs on a timer keeps working without anyone reopening the attachment, and without the attacker being present.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="pc-05" data-attempts="0">
<span class="ad-mission__num">Stage 4 · Command and Control · Network Evidence · INC-1075 · High</span>
<h4>Capture the Beacon Live</h4>
<p><strong>IT Lead · Follow-up · 9:35 AM</strong><br>Before you close anything, see the task in action for yourself. It's set to run every 15 minutes, and each run reaches out over the network.</p>
<p><strong>Task:</strong> Open Wireshark on the domain controller, start a capture, and wait for the task's next run. Filter to the address it reaches and report the destination port in the SYN packet.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Capture the Beacon Live" placeholder="port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{9443}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You already have the address from the task's Actions tab. This step is about watching the connection attempt happen, not just reading about it.</p>
<ul>
<li>Open Wireshark and start capturing on the domain controller's main interface.</li>
<li>In the filter bar, type <code>ip.addr == 203.0.113.91</code> and press Enter.</li>
<li>Wait. The task fires on a 15-minute cycle, so this may take a few minutes.</li>
<li>When a packet appears, open it and read Transmission Control Protocol → Destination Port in the Packet Details pane.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="8080|4444">Those ports belong to a beacon from another finding this phase, and that one is already closed. Capture this task's own connection instead.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{9443}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The capture shows a connection attempt and the port it aimed at. It doesn't show a reply, because this documentation-only address routes nowhere. Write it up as an attempt tied to the scheduled task, not as a working channel.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="pi-02" data-attempts="0">
<span class="ad-mission__num">Stage 4 · Command and Control · Network Evidence · INC-1075 · High</span>
<h4>Close Its Channel</h4>
<p><strong>IT Lead · Follow-up · 9:40 AM</strong><br>Now that you've seen it happen, stop it from happening again.</p>
<p><strong>Task:</strong> Add a narrow outbound Block rule for the TCP address and port you captured. Disable the training Allow rule afterward, then report the blocked destination port.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close Its Channel" placeholder="port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{9443}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This host allows outbound traffic by default, so disabling an Allow rule alone would not stop the connection. Use the task and capture to scope a Block rule to the observed destination and port.</p>
<ul>
<li>Open Windows Defender Firewall with Advanced Security with Win+R and <code>wf.msc</code>.</li>
<li>Select Outbound Rules and sort by Group to find the PurveX Lab rules.</li>
<li>Use the destination from the task's Actions tab and the port from your capture, then add a Block rule for that exact TCP address and port.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>New-NetFirewallRule -DisplayName "INC-1075 Beacon Block" -Group "PurveX Lab" -Direction Outbound -Action Block -Protocol TCP -RemoteAddress &lt;address&gt; -RemotePort &lt;port&gt; -Profile Domain</code></li>
<li>Disable the redundant allow rule with <code>Get-NetFirewallRule -DisplayName "Office Telemetry Upload" | Disable-NetFirewallRule</code>.</li>
<li>Verify it is enabled and outbound with <code>Get-NetFirewallRule -DisplayName "INC-1075 Beacon Block" | Select-Object Enabled, Direction, Action</code>. Check the destination with <code>Get-NetFirewallRule -DisplayName "INC-1075 Beacon Block" | Get-NetFirewallAddressFilter</code> and the port with <code>Get-NetFirewallRule -DisplayName "INC-1075 Beacon Block" | Get-NetFirewallPortFilter</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{9443}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The destination-specific Block rule stops matching traffic while preserving the task as evidence. Disabling the seeded Allow rule is cleanup, but the Block rule is the control that matters under this host's allow-by-default posture. The capture identifies a connection attempt, not a completed session.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="ao-01" data-attempts="0">
<span class="ad-mission__num">Stage 5 · Actions on Objectives · T1074.001 Local Data Staging · INC-1076 · High</span>
<h4>Find What Got Collected</h4>
<p><strong>IT Lead · Post-incident review · 10:00 AM</strong><br>A file is sitting on the IT share with no reason to be there. IT doesn't hold Wealth Management client data, and nobody on the team put it there.</p>
<p><strong>Task:</strong> Find the file in <code>C:\PurveX\Shares\IT</code> that does not belong there, and report its name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Find What Got Collected" placeholder="a file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{staged-export.zip}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Every other file on this share belongs to IT's own work, so look for the one that doesn't fit.</p>
<ul>
<li>Open <code>C:\PurveX\Shares\IT</code> in File Explorer.</li>
<li>Read every file name. IT's own files are about mirrors, checksums and hashes from earlier work.</li>
<li>Find the one named like an archive, not like anything IT produces.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ChildItem C:\PurveX\Shares\IT | Select-Object Name, LastWriteTime</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{staged-export.zip}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Collected data has to sit somewhere before it leaves the network, and that place is rarely where the data belongs. That's what T1074.001 (Local Data Staging) describes, and here it looks like an archive-style file on a share with no reason to hold client data.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="ao-02" data-attempts="0">
<span class="ad-mission__num">Stage 5 · Actions on Objectives · T1074.001 Local Data Staging · INC-1076 · High</span>
<h4>Take It Off the Share</h4>
<p><strong>IT Lead · Post-incident review · 10:05 AM</strong><br>The channel is already closed, so nothing can pull this file out from here. Even so, it needs to come off a share it was never supposed to be on.</p>
<p><strong>Task:</strong> Move the staged file from <code>C:\PurveX\Shares\IT</code> to <code>C:\PurveX\Quarantine</code>, then report the name of the folder it is in now.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Take It Off the Share" placeholder="a folder name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{quarantine}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Moving the file keeps it as evidence, whereas deleting it would destroy something the review still needs.</p>
<ul>
<li>On the domain controller, open PowerShell and change to <code>C:\PurveX\Shares\IT</code>.</li>
<li>Move the file with <code>Move-Item staged-export.zip C:\PurveX\Quarantine</code>.</li>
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

<div class="ad-mission ad-mission--capstone" data-id="pc-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 6 · Write-Up · Medium</span>
<h4>Two Chains and One Pattern</h4>
<p><strong>SOC Lead · Final write-up · 10:30 AM</strong><br>So far this phase you've worked two separate campaigns. One opened with a password spray, and this one opened with a phishing attachment.</p>
<p><strong>Task:</strong> Both campaigns planted scheduled tasks that attempted repeated outbound connections to unapproved destinations. Which Kill Chain stage describes the communication the tasks were intended to establish? The evidence shows connection attempts, not proof of a completed session or data leaving the network.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Two Chains and One Pattern" placeholder="a stage name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{command and control}" data-accept="commandandcontrol|c2">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Look at the stage after Installation: the tasks attempted to communicate with an external destination. Classify the intended activity, while keeping the observed connection attempts separate from a confirmed session.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="installation">Installation describes the scheduled tasks being placed. This question asks what stage their attempted outbound communication represents.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Command and Control}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Command and Control describes the intended communication with an external system. Here, the evidence shows repeated TCP connection attempts to documentation-only addresses, not completed sessions or successful exfiltration. A targeted block stops those observed connections; it does not prove every possible egress path is closed.</p>
</div>
</div>
</div>
</div>
