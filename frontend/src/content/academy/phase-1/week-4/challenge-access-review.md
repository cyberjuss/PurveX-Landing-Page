<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Quarterly Access Review</h3>
<p class="ad-brief__ask">Can you find who has more access than their job needs and fix it before the auditors arrive?</p>
<p>Compliance sent IT this quarter's findings, and each one is a real account or setting in your lab.</p>
<ul>
<li>Staff accounts with admin rights they should not keep</li>
<li>Access that outlived the reason it was given</li>
<li>Shared logins and guessed passwords in the Security log</li>
</ul>
<p>Every finding fixed, with evidence an auditor can check.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 6 solved</span>
</div>

<div class="ad-mission" data-id="w4-02" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Finding 01 · Warm-up · Authentication · Executive Request · INC-1093</span>
<h4>The MFA Exemption Request</h4>
<p><strong>CFO · 8:45 AM</strong><br>The MFA prompts slow me down when I'm approving payments between meetings<br>Can IT turn MFA off for the executive team? We're careful with our passwords<br><strong>A</strong> Agree since executives are busy and their passwords are long<br><strong>B</strong> Turn MFA off but make executives change their password every month instead<br><strong>C</strong> Keep MFA on and offer a faster method like number matching on the phone app or a hardware key because executives who approve payments are exactly who attackers phish<br><strong>D</strong> Keep MFA on at sign-in, but let a payment be approved from a reply-all confirmation email instead of a second prompt</p>
<p><strong>Task:</strong> Select how IT should answer and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The MFA Exemption Request" placeholder="A, B, C, or D" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A password is one factor, something you know. Ask what an attacker needs once they've phished it, and who an attacker most wants to phish at a financial firm. Then check that whatever approves the payment itself is protected the same way the sign-in is.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">A long password still falls to a convincing phishing page. MFA is what stops a stolen password from being enough on its own.</div>
<div class="ad-miss" data-guess="b">Changing a password more often doesn't help once it's been phished, because the attacker uses it straight away. A second factor is what stops them.</div>
<div class="ad-miss" data-guess="d">Email is exactly what a business email compromise attacker already controls once they've phished the inbox. Moving the second factor off the approval and onto a reply-all thread removes it from the one step that most needed it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{c}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The people who can approve payments are the first target of business email compromise, so say no to the exemption and fix the real complaint with a faster, phishing-resistant method like passkeys or a hardware key.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w4-04" data-attempts="0">
<span class="ad-mission__num">Finding 02 · Warm-up · Authorization · Critical · INC-1093</span>
<h4>The Temporary Domain Admin</h4>
<p><strong>Alex Rivera · IT · 9:00 AM</strong><br>During the server migration someone added a member of staff to Domain Admins "just for the weekend"<br>The migration finished weeks ago and nobody removed the access<br>The auditors want to know who it is and that it's fixed</p>
<p><strong>Task:</strong> Find the staff account in Domain Admins that shouldn't be there and remove it.<br>Report its username.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Temporary Domain Admin" placeholder="a username" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{priya.nair}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Domain Admins should hold only the built-in Administrator and the few accounts whose job is running the domain. A help desk technician isn't one of them.</p>
<ul>
<li>In Active Directory Users and Computers, open the Users container and then Domain Admins.</li>
<li>On the Members tab, find the staff account and click Remove.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADGroupMember "Domain Admins" | Select-Object SamAccountName</code></li>
<li>Once you have the account's name: <code>Remove-ADGroupMember -Identity "Domain Admins" -Members &lt;SamAccountName&gt; -Confirm:$false</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="administrator">The built-in Administrator belongs there. Look for a named member of staff.</div>
<div class="ad-miss" data-guess="alex.rivera">Alex is in IT Admins, not Domain Admins. Read the Domain Admins members list itself.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{priya.nair}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Domain Admins can do anything in the domain, including reading every mailbox and resetting every password. A help desk account with that power is a single phished password away from handing the whole firm to an attacker.</p>
</div>
<div>
<span>What to do</span>
<p>Remove the membership, confirm Priya still has the help desk access the job needs, and check the Security log for anything done with the extra rights in the meantime. Next time, grant admin rights through a separate admin account with an end date.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w4-03" data-attempts="0">
<span class="ad-mission__num">Finding 03 · Apply it · Authorization · High · INC-1071 · INC-1093</span>
<h4>Access That Outlived the Audit</h4>
<p><strong>Devon Brooks · Compliance · 9:30 AM</strong><br>Noor Ahmadi on the help desk can still open our case files<br>Noor got access in March to export data for one audit and nobody took it away<br>Please remove it today</p>
<p><strong>Task:</strong> Open <code>noor.ahmadi</code> and find the group that gives Compliance access.<br>Remove Noor from it and report the group's name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Access That Outlived the Audit" placeholder="a group name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{Compliance Users}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Authorization comes from groups. Read Noor's Member Of tab and the account's Description, which says how the access started.</p>
<ul>
<li>Use Find to open <code>noor.ahmadi</code> and read the Description.</li>
<li>On the Member Of tab, select the Compliance group and click Remove.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADPrincipalGroupMembership noor.ahmadi | Select-Object Name</code></li>
<li>Once you have the group's name: <code>Remove-ADGroupMember -Identity &lt;GroupName&gt; -Members noor.ahmadi -Confirm:$false</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="domain-users|it-users">That group is part of Noor's normal job. Remove the one that gives Compliance access.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Compliance Users}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Noor was authorized correctly in March, for one task. The task ended and the access didn't, so a help desk technician could still read Compliance's case files months later. Access that outlives its reason is the most common finding in any access review.</p>
</div>
<div>
<span>What to do</span>
<p>Remove the membership and note the date in the ticket. For future one-off access, set an end date when you grant it, or put a reminder in the ticket to take it back.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w4-06" data-attempts="0">
<span class="ad-mission__num">Finding 04 · Apply it · Authentication · Evidence · Event Viewer · INC-1093</span>
<h4>Has Someone Been Guessing?</h4>
<p><strong>Devon Brooks · Compliance · 10:00 AM</strong><br>Before we shut the shared reception login down the auditors want to know one thing<br>Has anyone been trying to guess its password? The Security log on the domain controller will say</p>
<p><strong>Task:</strong> Find the failed sign-ins for <code>frontdesk.shared</code> in the Security log and report how many there are.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Has Someone Been Guessing?" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{5}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Windows records a failed sign-in as Event ID 4625 and a successful one as 4624. Filter the log down to failures, then read each one closely: the log is not only this account's events, and a count that includes someone else's failed guesses is not the finding the auditors asked for.</p>
<ul>
<li>Open Event Viewer with Win+R and <code>eventvwr.msc</code>, then Windows Logs, Security.</li>
<li>Choose Filter Current Log, type <code>4625</code> in the event IDs box, and click OK.</li>
<li>Open each one and read Account Name under "Account For Which Logon Failed" rather than trusting Find's preview, which can land on the wrong field.</li>
</ul>
<p>In PowerShell, list the raw events first and inspect them before you trust any count:</p>
<ul>
<li><code>Get-WinEvent -FilterHashtable @{ LogName = "Security"; Id = 4625 } | Select-Object TimeCreated, Message</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4625|4624">That's the event ID, not the count. Read the account name on each failed sign-in and count only the ones that are actually this account.</div>
<div class="ad-miss" data-guess="#">Some of the failed sign-ins in this log belong to a different account entirely. Check each one's "Account For Which Logon Failed" before you count it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{5}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Five failed sign-ins against one account isn't a receptionist mistyping once or twice. It's consistent with someone guessing at an account whose password everyone can see anyway. The log turns "we think it's risky" into evidence the auditors can put in their report.</p>
</div>
<div>
<span>What to do</span>
<p>Export the five events and attach them to the finding, then disable the account in the next step. In a SOC you'd run the same 4625 search in the SIEM across every server at once.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w4-01" data-attempts="0">
<span class="ad-mission__num">Finding 05 · Apply it · Authentication · High · INC-1093</span>
<h4>Retire the Shared Login</h4>
<p><strong>Devon Brooks · Compliance · 10:30 AM</strong><br>The auditors found a reception login that three people use and the password is on a sticky note on the monitor<br>When something goes wrong at the front desk we can't say which of them did it<br>Find the account and shut it down</p>
<p><strong>Task:</strong> Find the account in the Operations users folder that more than one person signs in with and disable it.<br>Report its username.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Retire the Shared Login" placeholder="a username" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{frontdesk.shared}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A shared account usually gives itself away in its name or its Description. Check the accounts in Departments → Operations → Users.</p>
<ul>
<li>In Active Directory Users and Computers, open Departments → Operations → Users.</li>
<li>Read the Description of each account until you find the shared one.</li>
<li>Right-click it and choose Disable Account.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser -SearchBase "OU=Users,OU=Operations,OU=Departments,$((Get-ADDomain).DistinguishedName)" -Filter * -Properties Description | Select-Object SamAccountName, Description</code></li>
<li>Once you have the account's name: <code>Disable-ADAccount &lt;SamAccountName&gt;</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="riley.kwan|taylor.osei">That's a named person's own account. Look for the one whose Description says it's shared.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{frontdesk.shared}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Authentication is meant to prove who someone is. A login three people share proves nothing about which of them acted. A password on a sticky note means anyone walking past can sign in as all three.</p>
</div>
<div>
<span>What to do</span>
<p>Disable the shared account, give each receptionist their own login, and add them to the same group so they keep the access they need. Then every action at the front desk can be traced to one person.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="w4-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Finding 06 · Stretch · Broken Access Control · Client Portal · INC-1093</span>
<h4>Change One Number in the URL</h4>
<p><strong>Client complaint · 2:00 PM</strong><br>A client signed in to the PurveX client portal and viewed their statement at <code>/statements?client=1042</code><br>Out of curiosity they changed it to <code>1043</code> and saw another client's statement<br>What failed and what is the fix?<br><strong>A</strong> Broken access control so the server must check on every request that the signed-in client owns the statement<br><strong>B</strong> Authentication failed so the fix is to add MFA to the portal<br><strong>C</strong> Encryption failed so the fix is to turn on HTTPS<br><strong>D</strong> The client number is guessable so the fix is to replace it with a long random ID instead of a sequential one</p>
<p><strong>Task:</strong> Select the failure and the fix and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Change One Number in the URL" placeholder="A, B, C, or D" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The client really was who they said they were, and the connection was private. Ask what the server forgot to check after that — and whether hiding the number would fix that missing check or just make it harder to find by accident.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">The client was correctly signed in as themselves. MFA proves identity, which wasn't the problem here.</div>
<div class="ad-miss" data-guess="c">HTTPS keeps the page private between the client and the server. The server itself handed over a statement it should have refused.</div>
<div class="ad-miss" data-guess="d">A random ID only makes the number harder to guess by accident; it does not make the server check who the statement belongs to. Anyone who got a real ID another way, including an old link or a leaked one, would still see it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Authentication worked but the server never checked authorization, letting anyone signed in read any client's statement just by counting, so report it to the developers as critical and to Compliance as a possible breach.</p>
</div>
</div>
</div>
</div>
