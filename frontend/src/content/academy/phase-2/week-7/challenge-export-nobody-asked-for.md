<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Export Nobody Asked For</h3>
<p class="ad-brief__ask">Can you find what the attacker was here to take, stop it before it leaves, and close the gap that hid their biggest move?</p>
<p>The channel is cut, but the attacker had weeks inside before anyone noticed. Riley Grant wants to know what they were reaching for: data gathered somewhere it should not be, and any sign they went after the domain's own passwords. Then one last look at the whole intrusion, end to end.</p>
<ul>
<li>Data staged for theft, and what it really is</li>
<li>Evidence of a DCSync, and who ran it</li>
<li>The audit setting that would catch the next one</li>
</ul>
<p>An Actions on Objectives finding, and a full kill chain the report can stand on.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="aoo-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · Collection · Critical · PowerShell · INC-1076</span>
<h4>Something on the IT Share</h4>
<p><strong>Alex Rivera · IT · 8:00 AM</strong><br>"There's an archive on our share I didn't make, and nobody on my team did either. Its name sounds like someone was planning to move data out."</p>
<p><strong>Task:</strong> List the files on <code>C:\PurveX\Shares\IT</code> and find the archive.<br>Report its file name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Something on the IT Share" placeholder="a file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{staged-export.zip}" data-accept="staged-export">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the first command in Tools You'll Use. Look for a .zip.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="settlement-upload.ps1">That is a script from an earlier ticket. Alex is asking about an archive.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{staged-export.zip}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A file called staged-export.zip that nobody in IT made, on a share few people browse. That is exactly where an attacker gathers data before taking it out. Finding it here, still on the share, is the best outcome this stage offers: the data may not have left yet.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="aoo-02" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · File Types · High · PowerShell · INC-1076</span>
<h4>Is It Really a Zip?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:15 AM</strong><br>"Before anyone opens it, tell me what it is. You know by now that names lie."</p>
<p><strong>Task:</strong> Read the file's first bytes with Format-Hex.<br>Report the first two bytes as hex, with no spaces.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Is It Really a Zip?" placeholder="four hex characters" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{5075}" data-accept="0x5075|pu">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Format-Hex command in Tools You'll Use with the file's name. Read the first two pairs after the offset.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="504b|pk">That is what a real zip starts with. Read this file's own bytes.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{5075}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>50 75 is "Pu", the start of plain text, not the PK every real zip begins with. In your lab it is a stand-in with a training note inside. In a real case, a .zip that is not a zip might be a list of what the attacker meant to take, or an encrypted container, and you would say so in the report rather than assume. Either way, it does not get opened on a production server.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="aoo-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Containment · Critical · PowerShell · INC-1076</span>
<h4>Take It Off the Share</h4>
<p><strong>Devon Brooks · Compliance · 8:30 AM</strong><br>"If that holds client data, it can't stay where half of IT can copy it. But we need it for the breach assessment, so nobody deletes it."</p>
<p><strong>Task:</strong> Record the file's hash, then move it to <code>C:\PurveX\Quarantine</code>. Then find the ATT&amp;CK sub-technique for data gathered on one system before exfiltration.<br>Report its ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Take It Off the Share" placeholder="a technique ID like T1234.001" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1074.001}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Get-FileHash and Move-Item commands in Tools You'll Use. The technique is in Staging and Exfiltration.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1074">That is the parent, Data Staged. Report the sub-technique for staging on one system.</div>
<div class="ad-miss" data-guess="T1041|T1567.002">That is exfiltration, the data leaving. This file was still on the share.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1074.001}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Local Data Staging, T1074.001. The file is now out of reach on the share and kept intact, with its hash recorded, so Compliance can work out what was in it and whether a copy left. The open question for the report is the one from What Attackers Come For: did it leave? The network team's search for transfers after it was written answers that.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="aoo-04" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 04 · Apply it · DCSync · Critical · Event Viewer · INC-1080</span>
<h4>Who Asked for the Passwords?</h4>
<p><strong>Marcus Lee · Threat Intel · 9:00 AM</strong><br>"Another of our domain controllers does have Directory Service Access auditing on. Three 4662 events from last week, trimmed:"<br><code>Subject: DC02$ · Properties: {1131f6aa-9c07-11d1-f79f-00c04fc2dcd2}</code><br><code>Subject: DC02$ · Properties: {1131f6ad-9c07-11d1-f79f-00c04fc2dcd2}</code><br><code>Subject: ezra.lund · Properties: {1131f6aa-9c07-11d1-f79f-00c04fc2dcd2} {1131f6ad-9c07-11d1-f79f-00c04fc2dcd2}</code></p>
<p><strong>Task:</strong> Find the replication request that did not come from a domain controller.<br>Report the account that made it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Who Asked for the Passwords?" placeholder="an account name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{ezra.lund}" data-accept="ezra|lund">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Domain controllers' computer accounts end in $. DCSync explains which Subjects are normal.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="dc02$|dc02">DC02$ is a domain controller. Replication from it is normal.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{ezra.lund}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A user account asking for replication, including the secret-data right. That is a DCSync, and it is the same account you found holding Server Admins with no paperwork in Week 5. The finding links Installation to Actions on Objectives: the privilege the attacker granted was used to take every password hash in the domain. Treat every account as compromised, starting with krbtgt.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="aoo-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 05 · Apply it · DCSync · High · Active Directory · INC-1080</span>
<h4>The Right That Matters</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:15 AM</strong><br>"ezra.lund's request carried two GUIDs. Which one is the right that actually hands over password hashes?"<br><strong>A</strong> 1131f6aa-…, DS-Replication-Get-Changes<br><strong>B</strong> 1131f6ad-…, DS-Replication-Get-Changes-All<br><strong>C</strong> Neither, password hashes are never replicated</p>
<p><strong>Task:</strong> Select the right, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Right That Matters" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>DCSync has a table of the two rights and what each one allows.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">That right returns ordinary directory changes. The one with "All" adds the secret data.</div>
<div class="ad-miss" data-guess="c">Hashes are replicated, which is how every domain controller can check passwords. That is exactly what DCSync abuses.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>DS-Replication-Get-Changes-All, 1131f6ad-…, is the right that includes password hashes. It is the GUID to build a detection on: alert whenever it appears in a 4662 whose Subject does not end in $. That one rule would have caught this DCSync the moment it happened.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="aoo-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 06 · Apply it · ATT&amp;CK · Medium · MITRE ATT&amp;CK · INC-1080</span>
<h4>Name the Theft</h4>
<p><strong>Marcus Lee · Threat Intel · 9:25 AM</strong><br>"For the report: which ATT&amp;CK sub-technique is a DCSync?"</p>
<p><strong>Task:</strong> Find the sub-technique.<br>Report its ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Name the Theft" placeholder="a technique ID like T1234.001" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1003.006}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>DCSync names the technique, under OS Credential Dumping.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1003">That is the parent, OS Credential Dumping. Report the DCSync sub-technique.</div>
<div class="ad-miss" data-guess="T1558.003">That is Kerberoasting, from Week 4. This is replication.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1003.006}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>T1003.006, OS Credential Dumping: DCSync. It sits under Credential Access, and in this intrusion it is the attacker's real objective alongside the staged data: with every hash in hand, including krbtgt's, they can come back as anyone. The recovery plan follows from that, starting with resetting krbtgt twice.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="aoo-07" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · Audit Policy · High · auditpol · INC-1080</span>
<h4>Make Sure We See the Next One</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:40 AM</strong><br>"We only know about the DCSync because one other domain controller was auditing. Ours wasn't. Fix that."</p>
<p><strong>Task:</strong> Turn on success auditing for Directory Service Access on your domain controller. Then work out which event ID it will now produce for a replication request.<br>Report the event ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Make Sure We See the Next One" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4662}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the auditpol /set command in Tools You'll Use, run as administrator. The event ID is the one in this case's evidence.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4624|4625|4769">That event records sign-ins or tickets. Replication requests are recorded as an operation on a directory object.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4662}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>With Directory Service Access audited, replication requests are recorded as 4662. In production you would also add an audit entry on the domain object and forward the events to a central log, so an attacker with admin rights cannot clear them. Detection has to exist before the attack, and now it does.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="aoo-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 08 · Stretch · Kill Chain Review · Report to Leadership · INC-1072 to INC-1080</span>
<h4>The Whole Chain</h4>
<p><strong>Riley Grant · Tier 2 Lead · 10:00 AM</strong><br>"Leadership will fund one control first. Look back over all seven weeks: fake names, a disguised attachment nobody opened, a service account signing in with the right password, a task, a grant, a beacon, staged data and a DCSync. Which control breaks this chain earliest?"<br><strong>A</strong> Enforce DMARC and block executable attachments at the mail gateway<br><strong>B</strong> Long unique passwords and MFA for every account that can sign in over the network, service accounts included<br><strong>C</strong> Block all outbound traffic to destinations the business does not need</p>
<p><strong>Task:</strong> Find the stage where the attacker actually got in, then enter the letter of the control that stops that stage.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Whole Chain" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The attachment was caught before anyone opened it. How did the attacker actually get their first working access?</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">A good control, and Week 3 recommended it. But nobody opened that attachment, so it was not how the attacker got in.</div>
<div class="ad-miss" data-guess="c">That would have stopped the beacon in Week 6, but by then the attacker was already in, with a task and an admin grant. Look earlier.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The attacker got in with a working password for a service account. Everything after, the task, the grant, the beacon, the staging and the DCSync, depended on that one sign-in. Strong unique passwords and MFA stop it at Exploitation, the earliest stage in this chain where the attacker succeeded. That is the core lesson of the kill chain: break the earliest link that actually held, and every later stage never happens.</p>
</div>
<div>
<span>What to do</span>
<p>Write the report in kill chain order, one finding per stage with its ATT&amp;CK ID, and finish with this recommendation. That is the shape a real intrusion report takes, and you now have every piece of it.</p>
</div>
</div>
</div>
</div>
