<div class="ad-brief">
<p class="rd-kicker">Campaign 4 of 4</p>
<h3>The Keys to the Domain</h3>
<p class="ad-brief__ask">Can you catch an attack that uses Active Directory exactly as designed?</p>
<p>No guessed password, no attachment and no open door this time.</p>
<ul>
<li>The Kerberoasting request and the account behind it</li>
<li>The DCSync and what allowed it</li>
<li>The audit that would have caught both</li>
</ul>
<p>Both techniques caught, and the attack surface closed.<br>Most steps check your Phase 1 lab, so keep it running.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 9 solved</span>
</div>

<div class="ad-mission" data-id="rk-01" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exploitation · T1558.003 Kerberoasting · INC-1079 · High</span>
<h4>Read the Ticket Request</h4>
<p><strong>IT Lead · Routine log review · 9:00 AM</strong><br>The domain controller logs every service ticket request it receives, and one in the Security log doesn't fit normal service traffic. A service ticket request is also how an attacker quietly collects a service account's password to crack offline, so this one needs a proper look, not a pass.</p>
<p><strong>Task:</strong> Find the Kerberos service ticket request (event 4769) for <code>svc-reports</code>, and report the Ticket Encryption Type field exactly as it appears in the log.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Read the Ticket Request" placeholder="a hex value" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{0x17}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A healthy, modern service ticket uses AES, and this one doesn't.</p>
<ul>
<li>Open Event Viewer, Windows Logs → Security, and filter for Event ID 4769.</li>
<li>Find the request where the Service Name is <code>svc-reports</code>.</li>
<li>Read Ticket Encryption Type in the General tab, which is written as a hex code.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-WinEvent -LogName Security -FilterHashtable @{Id=4769} -MaxEvents 50 | Format-List TimeCreated, Message</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="0x12">That's AES256, the encryption a healthy modern ticket uses. This ticket uses something weaker, so read the value again.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{0x17}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>0x17 is RC4, a fast encryption type that can be broken. Attacker tools request RC4 on purpose, because an RC4 ticket can be cracked offline against the account's password hash, while an AES ticket resists that far better. CISA and its Five Eyes partners list Kerberoasting among the most common techniques they see turn a single foothold into full domain control.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rk-02" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exploitation · T1558.003 Kerberoasting · INC-1079 · High</span>
<h4>Find the Account Behind It</h4>
<p><strong>IT Lead · Follow-up · 9:05 AM</strong><br>svc-reports has a Service Principal Name registered, and that's what allowed anyone to request a ticket for it in the first place.</p>
<p><strong>Task:</strong> Find the SPN registered on <code>svc-reports</code> and report it exactly as Active Directory stores it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Find the Account Behind It" placeholder="an SPN" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{reports/svc-reports.purvexfinancial.local}" data-accept="reports/svc-reports.purvexfinancial.local">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>An SPN lets any domain user ask for a ticket to that service by name, without ever touching the account's password.</p>
<ul>
<li>Open Active Directory Users and Computers, find <code>svc-reports</code>, and open its Attribute Editor tab.</li>
<li>Read the <code>servicePrincipalName</code> attribute.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser svc-reports -Properties ServicePrincipalNames | Select-Object -ExpandProperty ServicePrincipalNames</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{REPORTS/svc-reports.purvexfinancial.local}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Any domain user, not just an admin, can ask for a ticket to any registered SPN. That's normal Kerberos behavior rather than a bug, which means the SPN itself isn't the weakness. The weakness is the account behind it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rk-04" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exploitation · T1558.003 Kerberoasting · INC-1079 · High</span>
<h4>Check What Let This Happen</h4>
<p><strong>IT Lead · Follow-up · 9:08 AM</strong><br>RC4 showed up in that ticket request for a reason. Every account has a setting that controls which encryption types it's allowed to use.</p>
<p><strong>Task:</strong> Read the <code>msDS-SupportedEncryptionTypes</code> attribute on <code>svc-reports</code> and report its raw value.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Check What Let This Happen" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This attribute is a bitmask. A value of 4 means only RC4-HMAC is allowed, while 24 would mean both AES128 and AES256 are.</p>
<ul>
<li>Open Active Directory Users and Computers, find <code>svc-reports</code>, and open its Attribute Editor tab.</li>
<li>Read <code>msDS-SupportedEncryptionTypes</code>.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser svc-reports -Properties msDS-SupportedEncryptionTypes | Select-Object msDS-SupportedEncryptionTypes</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Without AES enabled here, every ticket for this account has to come back as RC4, no matter who asks or what tool they use. As a result, the weak encryption wasn't the attacker's choice. It was the account's own configuration, left over from before the domain required AES.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="rk-03" data-attempts="0">
<span class="ad-mission__num">Stage 1 · Exploitation · T1558.003 Kerberoasting · INC-1079 · High</span>
<h4>Close the Attack Surface</h4>
<p><strong>IT Lead · Follow-up · 9:10 AM</strong><br>The service owner confirms the reporting job was retired months ago and has no remaining dependencies. The service account is still enabled and its SPN remains registered.</p>
<p><strong>Task:</strong> Disable <code>svc-reports</code>, remove its obsolete SPN, and report how many SPNs remain on the account.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close the Attack Surface" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{0}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The owner has confirmed the job and its dependencies are retired. Disable the unused account, remove its obsolete SPN, and verify it has none left. This removes the SPN-based service-ticket request path for this account; it does not remove Kerberoasting exposure from other accounts or SPNs in the domain.</p>
<ul>
<li>Open PowerShell as administrator.</li>
<li>Disable the account with <code>Disable-ADAccount -Identity svc-reports</code>.</li>
<li>Run <code>setspn -D "REPORTS/svc-reports.purvexfinancial.local" svc-reports</code>.</li>
<li>Verify the change with <code>Get-ADUser svc-reports -Properties Enabled, ServicePrincipalNames | Select-Object Enabled, ServicePrincipalNames</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{0}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The owner confirmed the reporting job has no dependencies, so disabling the stale account and removing its SPN are appropriate. For an active service, confirm the owner and dependencies before changing its SPN; if it must remain, use a managed strong credential and supported encryption, then monitor ticket requests. Removing this one SPN does not address other service accounts in the domain.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rk-05" data-attempts="0">
<span class="ad-mission__num">Stage 2 · Actions on Objectives · T1003.006 DCSync · INC-1080 · High</span>
<h4>Enable Directory Service Access Auditing</h4>
<p><strong>IT Lead · Hardening review · 2:00 PM</strong><br>DCSync uses legitimate directory replication rights to request sensitive directory data. The Directory Service Access audit policy is currently off. Enable the policy, then identify the event a matching audited operation can generate.</p>
<p><strong>Task:</strong> Enable successful Directory Service Access auditing on the domain controller, then report the event ID generated when a directory operation also matches an object's audit SACL.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the event ID generated by an audited directory access" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4662}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>It's an advanced audit subcategory that's off by default, much like the process-creation auditing you fixed earlier this phase.</p>
<ul>
<li>For this hosted exercise, open Group Policy Management with Win+R and <code>gpmc.msc</code>, then edit <code>Default Domain Controllers Policy</code>.</li>
<li>Go to Computer Configuration → Policies → Windows Settings → Security Settings → Advanced Audit Policy Configuration → Audit Policies → DS Access.</li>
<li>Open <strong>Audit Directory Service Access</strong>, tick Configure, and tick Success.</li>
<li>Run <code>gpupdate /force</code>, then confirm with <code>auditpol /get /subcategory:"Directory Service Access"</code>.</li>
<li>For production DCSync coverage, also verify the domain root object's SACL. In Active Directory Users and Computers, enable View > Advanced Features, then open the domain Properties > Security > Advanced > Auditing tab. Event 4662 is generated only when both the policy and a matching object SACL are in place.</li>
<li>In production, use a reviewed GPO linked to the Domain Controllers OU, follow the approved domain-object SACL baseline, and confirm events reach the central collector. Check expected event volume before broadening audit scope. This hosted exercise grades the audit-policy setting, not the SACL.</li>
<li>Do not run a credential-replication tool just to test this setting. Validate the audit policy and SACL through approved configuration review.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4769">That's the Kerberos ticket event from the earlier step. DCSync uses AD replication rather than a service ticket.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4662}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Event 4662 is generated only when the operation matches an audited entry in the directory object's SACL and successful Directory Service Access auditing is enabled. Verify both controls before relying on this detection; enabling the policy alone does not prove DCSync activity will be logged.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rk-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 2 · Actions on Objectives · T1003.006 DCSync · INC-1080 · High</span>
<h4>Know What You Are Looking For</h4>
<p><strong>IT Lead · Hardening review · 2:05 PM</strong><br>Auditing is on, so now you need the one detail that separates a real DCSync request from a domain controller's own replication traffic.<br><strong>A</strong> The account name, since only administrators ever appear in event 4662.<br><strong>B</strong> The access mask: Control Access (0x100), naming the replication-change rights in Properties, requested by an account that isn't a known domain controller.<br><strong>C</strong> The time of day, since replication only happens overnight.</p>
<p><strong>Task:</strong> Select the detail that distinguishes the two, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Know What You Are Looking For" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Domain controllers replicate with each other constantly and legitimately, at any hour, under their own computer accounts. So the question isn't whether this access happened, but who asked for it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Any account can appear here, including a compromised ordinary user account that has been granted the right permissions. The name alone won't tell you that.</div>
<div class="ad-miss" data-guess="c">Real replication happens around the clock, not just overnight, so the time alone proves nothing.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The real signal is Control Access (0x100) together with the Properties field naming DS-Replication-Get-Changes and DS-Replication-Get-Changes-All, requested by anything other than a domain controller's own computer account. That distinction matters because 0x100 alone also covers ordinary, unrelated operations.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="rk-07" data-attempts="0">
<span class="ad-mission__num">Stage 2 · Actions on Objectives · T1003.006 DCSync · INC-1080 · High</span>
<h4>Rule Out the Legitimate Case First</h4>
<p><strong>IT Lead · Hardening review · 2:10 PM</strong><br>Before this becomes an incident, rule out the one account in your lab that's actually supposed to carry this right.</p>
<p><strong>Task:</strong> Name the one account in your lab that legitimately has replication rights by default, in the form it would appear as the requester in event 4662.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Rule Out the Legitimate Case First" placeholder="an account name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{dc01$}" data-accept="dc01">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>By default, this right belongs to the domain controller's own computer account, not to a person's account.</p>
<ul>
<li>Every domain controller has a computer account in Active Directory, named after the machine with a trailing <code>$</code>.</li>
<li>In this lab, that machine is <code>dc01</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="administrator">An administrator's user account doesn't carry replication rights by default. That right belongs to the domain controller's computer account.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{DC01$}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Your lab has only one domain controller, so it has no real replication partner. In your environment, then, event 4662 carrying this access from anything other than <code>DC01$</code> has no innocent explanation. On a real network with several DCs, you'd also check the requester against a known list of replication partners. This lab lets you skip straight to the finding.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rk-08" data-attempts="0">
<span class="ad-mission__num">Stage 3 · Real Evidence · Low</span>
<h4>Read the Richer Log</h4>
<p><strong>IT Lead · Tooling note · 2:15 PM</strong><br>Sysmon is now running on the domain controller. It logs process creation in more detail than the plain Security log, including the parent process, the full command line and the binary's hash.</p>
<p><strong>Task:</strong> Find the Sysmon Process Creation event (event 1) for <code>klist.exe</code>, and report the name of its parent process.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Read the Richer Log" placeholder="a process name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{powershell.exe}" data-accept="powershell">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Where the plain Security log tells you a process ran, Sysmon also tells you what started it.</p>
<ul>
<li>Open Event Viewer and expand Applications and Services Logs → Microsoft → Windows → Sysmon → Operational.</li>
<li>Filter for Event ID 1 and find the one where Image ends in <code>klist.exe</code>.</li>
<li>Read ParentImage in the event's details.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-WinEvent -LogName "Microsoft-Windows-Sysmon/Operational" -FilterXPath "*[System[(EventID=1)]]" -MaxEvents 50 | Where-Object Message -match "klist.exe"</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{powershell.exe}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Process lineage is the thing the plain Security log can't give you. It tells you not only that a tool ran, but what launched it. A SOC with only 4624 and 4625 can prove that a sign-in happened, but a SOC with Sysmon can prove what that sign-in did once it was in.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="rk-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Stage 4 · Write-Up · Medium</span>
<h4>Two Techniques and No Malware</h4>
<p><strong>SOC Lead · Final write-up · 2:30 PM</strong><br>You've worked four campaigns this phase. Three of them needed something delivered or guessed to get started, but this one needed neither.</p>
<p><strong>Task:</strong> Name the single word that best describes what Kerberoasting and DCSync both abuse to work at all.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Two Techniques and No Malware" placeholder="one word" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{trust}" data-accept="design|features|functionality">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Notice that neither technique exploits a bug. Both use Kerberos and Active Directory replication exactly as Microsoft built them to work.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{trust}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Both Kerberoasting and DCSync abuse intended behavior rather than a bug, so spotting them comes down to small signs like an encryption type or an access mask, not an exploit to patch.</p>
</div>
</div>
</div>
</div>
