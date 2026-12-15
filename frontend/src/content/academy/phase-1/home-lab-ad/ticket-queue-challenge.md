<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Ticket Queue</h3>
<p class="ad-brief__ask">When a request lands in your queue, can you check what is actually true before you change anything?</p>
<p>The PurveX Financial help desk queue is full, and every ticket is a claim to verify.</p>
<ul>
<li>Accounts and groups that do not match what the ticket says</li>
<li>Settings in DNS and the firewall and Group Policy that are wrong</li>
<li>Gaps in logging and password rules</li>
</ul>
<p>Each ticket closed with the right change in your lab.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 20 solved</span>
</div>

<div class="ad-mission" data-id="tq-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · INC-1041 · Low</span>
<h4>Missing Announcements</h4>
<p><strong>Jamie Torres · Wealth Management · 9:12 AM</strong><br>"I started last week and I still haven't gotten a single company-wide email even though everyone else on my team has. Can you check my access?"</p>
<p><strong>Task:</strong> Find the group that sends firm-wide announcements and add Jamie if they are missing.<br>Report how many members the group has.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Missing Announcements" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{9}" data-lab-answer="members:All Employees">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Company-wide mail comes from a firm-wide group rather than a department group, so look in AccessLevels and read each group's Description.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Expand AccessLevels and open the group whose Description mentions company-wide announcements.</li>
<li>On the Members tab, add <code>jamie.torres</code> if they are missing and click Apply.</li>
<li>Reopen the group after Apply and count the Members tab, including Jamie.</li>
<li>Type that number here.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="jamie-torres|all-employees">Report how many members the group has as a number.</div>
<div class="ad-miss" data-guess="#">Count every entry on the Members tab of All Employees once Jamie is in it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{9}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Jamie was missing from <code>All Employees</code>, so every company-wide notice skipped them, including the policy and security updates staff are expected to follow.</p>
</div>
<div>
<span>What to do</span>
<p>The fix is to add them to <code>All Employees</code> and confirm they appear on its member list. Once they are there, the next company-wide email will reach them.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-02" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Warm-up · INC-1042 · Low</span>
<h4>Locked Out</h4>
<p><strong>Riley Kwan · Operations · 8:47 AM</strong><br>"It won't let me sign in. I typed my password wrong a few times so I think I locked myself out. Can you unlock me?"</p>
<p><strong>Task:</strong> Open Riley's account before you take the action they asked for.<br>Restore sign-in if something is blocking them, then report what was wrong by typing <code>locked</code> or <code>disabled</code>.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Locked Out" placeholder="locked or disabled" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{disabled}" data-accept="account-is-disabled|account-disabled">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A caller describes a symptom, but it's the Account tab that shows you the cause. Keep in mind that locked out and disabled are separate settings, each with its own fix.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Right-click the domain and use Find to search for <code>riley.kwan</code>.</li>
<li>Open the account, go to the Account tab, and check both Unlock account and Account is disabled.</li>
<li>The Unlock account box is grayed out when nothing is locked. Read that as a finding and keep going.</li>
<li>Fix the setting that is blocking them, then submit the cause rather than the word they used.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser riley.kwan -Properties LockedOut, Enabled | Select-Object Name, LockedOut, Enabled</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="locked|locked-out|lockout|account-locked|account-locked-out|unlock|unlocked">Riley described a symptom. Open the Account tab and check both Unlock account and Account is disabled before you decide.</div>
<div class="ad-miss" data-guess="enabled|enable">That is the state after your fix. Report what was blocking Riley before you changed anything.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
        <p class="ad-flag__code"><code>GTF{disabled}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Riley believed they were locked out, but the account was actually disabled. An unlock would not have restored their sign-in, so they would have stayed blocked while the ticket showed as closed.</p>
</div>
<div>
<span>What to do</span>
<p>That is why you read the Account tab first and then enable the account. Close the ticket on what you verified, rather than on the word the caller happened to use.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · INC-1043 · Medium</span>
<h4>New Hire Access</h4>
<p><strong>Alex Rivera · IT · 10:30 AM</strong><br>"Casey Reed starts on the help desk today and needs the same access as the rest of the IT team. I also suspect a few old accounts are still sitting in IT Users. The intern's account was supposed to close under a ticket. Can you send me that ticket number so I can find out why it never did?"</p>
<p><strong>Task:</strong> Read and report the ticket reference in the leftover intern account's Description. Then create <code>casey.reed</code> with IT Users only, remove the intern from <code>IT Users</code> and disable that account without deleting it, and remove the backup service account from the staff group without disabling the service.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for New Hire Access" placeholder="ticket number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{ctf-ticket-1043}" data-accept="1043|ctf-1043">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Create Casey in Departments → IT → Users and copy the groups of a current IT person. The intern's existing Description contains a ticket reference and an old cleanup note; use the reference to locate the work, but follow the current approved request and preserve the account record. Before changing the backup account's group membership, check the service owner and job dependencies. If the membership is not required, remove it from IT Users and monitor the next backup run; do not disable the service account.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Expand <code>Departments</code> → <code>IT</code> → <code>Users</code> and create <code>casey.reed</code> there.</li>
<li>The wizard refuses a simple password, so give Casey a long one with mixed case and a number.</li>
<li>Open the Members tab of <code>IT Users</code> and open each name that is not a current IT person.</li>
<li>Read the ticket reference from the intern's Description and record it in the ticket notes before changing access.</li>
<li>Remove the intern from IT Users, then disable the account. Keep the account record so the team can review its history.</li>
<li>Remove <code>svc-backup-job</code> from IT Users, but leave the service account enabled and intact.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="inc-1043">That is the queue number on this ticket. Report the reference written in the intern account's Description.</div>
<div class="ad-miss" data-guess="old-intern|old-intern-account">That is the account. Open its General tab and report the ticket number in Description.</div>
<div class="ad-miss" data-guess="casey-reed">Casey is the new hire. Report the ticket number in the leftover intern account's Description.</div>
<div class="ad-miss" data-guess="1044|ctf-ticket-1044|svc-backup-job">That belongs to the backup service account. Open the leftover intern account and read its Description.</div>
<div class="ad-miss" data-guess="1041|1042|1045|1047|1050|1051|ctf-ticket-1041|ctf-ticket-1042|ctf-ticket-1045|ctf-ticket-1047|ctf-ticket-1050|ctf-ticket-1051">That reference belongs to another account. Open the leftover intern account in IT Users and read its Description.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
        <p class="ad-flag__code"><code>GTF{ctf-ticket-1043}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>IT Users included an intern account and a service account that did not belong in the staff group. Removing those memberships limits access, while disabling the former intern and preserving its record prevents future sign-ins without discarding audit context. The backup account stays enabled because it still runs a job.</p>
</div>
<div>
<span>What to do</span>
<p>The complete fix has three parts:</p>
<ol>
<li>Create Casey with IT Users only.</li>
<li>Remove the intern from IT Users and disable the account, preserving its directory record for review.</li>
<li>Remove the service account from the staff group while leaving the service enabled.</li>
</ol>
<p>Then confirm the member list shows only current IT staff and Casey, and verify the backup job completes after the membership change.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · INC-1044 · Medium</span>
<h4>The Backup Account</h4>
<p><strong>Morgan Lee · Compliance · 1:05 PM</strong><br>"Our review of <code>svc-backup-job</code> found no approved run window on the account, so we can't sign off on it. IT says the approved hours were recorded in the directory when the account was set up. Can you put them on the account and tell me what they are?"</p>
<p><strong>Task:</strong> Find the approved run window on the folder that holds <code>svc-backup-job</code> and write it on the account's Description.<br>Type the same window here in the format 00:00-00:00.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Backup Account" placeholder="00:00-00:00" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{01:00-03:00}" data-accept="1:00-3:00|0100-0300|1am-3am|1:00am-3:00am">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The account's own Description says the window isn't set, so look one level up. The approved hours are recorded on the OU directly above the account.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Use Find on the domain to locate <code>svc-backup-job</code> and note the folder that holds it.</li>
<li>Open that OU's Properties and read its Description.</li>
<li>Write the window into the account's Description on the General tab and click Apply.</li>
<li>Copy it exactly as the folder writes it, including the colons and the dash. The lab check reads that line, so a reworded window fails.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="window-not-set">That is the account's current Description. The approved hours are on the folder that holds the account.</div>
<div class="ad-miss" data-guess="serviceaccounts">That is the folder. Type the approved window from its Description in the format 00:00-00:00.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
        <p class="ad-flag__code"><code>GTF{01:00-03:00}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Auditors cannot rely on hours that only live on a folder. Once the window is on the account itself, a sign-in at noon stands out as a problem instead of passing unnoticed.</p>
</div>
<div>
<span>What to do</span>
<p>Copy the approved window from the ServiceAccounts folder onto the account's Description, and confirm it saved.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-05" data-attempts="0">
<span class="ad-mission__num">Ticket 05 · Apply it · INC-1045 · High</span>
<h4>The Transfer That Did Not Happen</h4>
<p><strong>Devon Brooks · Compliance · 11:20 AM</strong><br>"HR moved Taylor Osei from Operations to Compliance today, and Taylor starts on our work this morning. Taylor still can't open the Compliance share. Can you sort out the account, and tell me what title the directory still lists for Taylor so I can get it corrected?"</p>
<p><strong>Task:</strong> Read the Title on <code>taylor.osei</code>, then move the account into the Compliance Users folder and swap the department groups.<br>Type that Title here, as Devon asked.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Transfer That Did Not Happen" placeholder="title on the account" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{operations-analyst}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Moving the account brings the right Group Policy with it, because policy follows the folder, but you have to change the groups yourself since they do not move with the account. The title is a separate field that neither change touches, which is why Devon is asking about it.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Right-click <code>taylor.osei</code> and choose Move, then select Departments → Compliance → Users.</li>
<li>Use Move rather than dragging. A dragged account can land on the folder above the one you meant.</li>
<li>On the Member Of tab, add <code>Compliance Users</code> and remove <code>Operations Users</code>.</li>
<li>Open the General tab and type the Title you see there, not the department Taylor moved to.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="compliance|compliance-analyst|compliance-officer|regulatory-analyst">That is where Taylor works now. Type the Title field on taylor.osei exactly as it is written.</div>
<div class="ad-miss" data-guess="operations">That is a department. Type the full Title field from the General tab.</div>
<div class="ad-miss" data-guess="compliance-users|operations-users">That is a group. Report the Title field on the General tab.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
        <p class="ad-flag__code"><code>GTF{operations-analyst}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Taylor was still sitting in Operations with Operations access, so Compliance policies did not apply and the old access stayed open. An HR notice changes nothing in the directory until someone acts on it.</p>
</div>
<div>
<span>What to do</span>
<p>To act on it, move the account to Departments → Compliance → Users and swap <code>Operations Users</code> for <code>Compliance Users</code>. Then confirm both changes before you close the ticket.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-11" data-attempts="0">
<span class="ad-mission__num">Ticket 06 · Apply it · INC-1047 · Medium</span>
<h4>Contractor Offboarding</h4>
<p><strong>Riley Kwan · Operations · 4:40 PM</strong><br>"Kai Mendes was a contractor on the settlements team and the engagement is over, so please shut off Kai's access. We still need Kai's records for the final invoice review next month. Who sponsored Kai? Their sign-off goes on that invoice."</p>
<p><strong>Task:</strong> Disable <code>kai.mendes</code> and remove it from <code>Operations Users</code> without deleting the account.<br>Report the sponsor named in the account's Description.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Contractor Offboarding" placeholder="first and last name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{taylor-osei}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>When someone leaves, their account is disabled rather than deleted, so that its history stays available to auditors.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Right-click the domain and use Find to search for <code>kai.mendes</code>.</li>
<li>Open the account and read the sponsor in Description on the General tab.</li>
<li>Remove <code>Operations Users</code> on the Member Of tab, then right-click the account and choose Disable Account.</li>
<li>The account icon gains a small down arrow once it is disabled. That is the confirmation.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Remove-ADGroupMember "Operations Users" -Members kai.mendes</code></li>
<li><code>Disable-ADAccount kai.mendes</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="kai-mendes">That is the contractor. The sponsor is the person named in Kai's Description on the General tab.</div>
<div class="ad-miss" data-guess="operations-manager|riley-kwan">Riley raised the ticket. Report the sponsor named in Kai's Description by first and last name.</div>
<div class="ad-miss" data-guess="taylor|osei">Type the sponsor's first and last name.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{taylor-osei}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A contractor account that stays enabled after the work ends is an unwatched way in. If its password ever leaks, nobody notices the sign-in, because nobody expects one.</p>
</div>
<div>
<span>What to do</span>
<p>Disable the account and remove its groups on the day the engagement ends. Keep the account itself, though, so its history is still there for the invoice review and any audit.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-12" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · INC-1048 · Medium</span>
<h4>Admin Rights Request</h4>
<p><strong>Sam Whitfield · Wealth Management · 9:58 AM</strong><br>"I need a charting tool installed before a client meeting this afternoon and the IT queue is backed up. A colleague said if I'm in the Server Admins group I can install it myself. Can you add me?"</p>
<p><strong>Task:</strong> Read the Description on <code>Server Admins</code> before you decide.<br>Leave Sam's groups as they are, and report the access level the group grants as a number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Admin Rights Request" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{2}" data-accept="level-2|level2">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A request names the access someone wants, but the group's Description tells you what that access really covers. Read it before you decide.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Expand AccessLevels and open <code>Server Admins</code>.</li>
<li>Read Description on the General tab and compare it with what Sam needs.</li>
<li>Do not add Sam. If you added them while reading the group, remove them again before you submit.</li>
<li>Type the access level from the Description here.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="no|deny|denied">Leaving Sam's groups alone is right. Report the access level number from the Description on Server Admins.</div>
<div class="ad-miss" data-guess="server-admins">Report the access level as a number.</div>
<div class="ad-miss" data-guess="#">Open Server Admins in AccessLevels and read the level named at the start of its Description.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{2}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Server Admins controls the firm's servers. An advisor with that access could be tricked into running malware with server rights, and installing one app does not need that much power.</p>
</div>
<div>
<span>What to do</span>
<p>Deny the request, and route the install to IT through a normal software ticket. The principle to remember is to grant the access a job needs, not the access a shortcut needs.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-13" data-attempts="0">
<span class="ad-mission__num">Ticket 08 · Apply it · INC-1049 · Medium</span>
<h4>Audit Finding</h4>
<p><strong>Morgan Lee · Compliance · 2:15 PM</strong><br>"The quarterly access review found a staff account whose password never expires. Policy allows that only on service accounts. Can you fix it and tell me whose account it was, so I can close the finding?"</p>
<p><strong>Task:</strong> Find the staff account with Password never expires set, and clear it without disabling the account.<br>Report its username.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Audit Finding" placeholder="username" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{noah-kim}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>When you search for this setting, you'll also find <code>svc-backup-job</code>, which is allowed to keep it. The account you want belongs to a person.</p>
<ul>
<li>Run the search below in PowerShell on the domain controller.</li>
<li>Skip the service account and note the person's username.</li>
<li>Open that account in Active Directory Users and Computers and go to the Account tab.</li>
<li>Account options is a list that scrolls, so clear Password never expires there and click Apply.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Search-ADAccount -PasswordNeverExpires -UsersOnly | Select-Object Name, SamAccountName</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="svc-backup-job|service-backup">Service accounts may keep this setting. Find the account that belongs to a person.</div>
<div class="ad-miss" data-guess="administrator|guest|krbtgt">That is a built-in account rather than a staff member. Look for a person whose account sits in a department Users folder.</div>
<div class="ad-miss" data-guess="noah|kim">Type the full username as Active Directory shows it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{noah-kim}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>If a person's password never expires, it can remain usable until someone detects the exposure and resets it. Clearing this setting restores the account's configured expiration behavior, but it does not replace an immediate reset when a credential is known or suspected to be compromised.</p>
</div>
<div>
<span>What to do</span>
<p>That is why you clear the setting on staff accounts and leave it only on documented service accounts. It is also worth rechecking that list during each access review.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-14" data-attempts="0">
<span class="ad-mission__num">Ticket 09 · Apply it · INC-1050 · Low</span>
<h4>New Laptop Missing Policies</h4>
<p><strong>Jordan Ellis · Finance and Accounting · 8:20 AM</strong><br>"My new laptop FIN-LT14 is joined to the domain but I still don't have the Finance drive maps my old one had. Can you take a look?"</p>
<p><strong>Task:</strong> Find where <code>FIN-LT14</code> sits in the directory and move it to Departments → FinanceAccounting → Workstations.<br>Report the name of the folder it was sitting in.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for New Laptop Missing Policies" placeholder="folder name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{computers}" data-accept="cn=computers">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think about where a computer lands when it joins the domain without a chosen OU. It goes into a default container, and no Group Policy linked to an OU can reach it there.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Expand <code>purvexfinancial.local</code> and look inside the default folders until you find <code>FIN-LT14</code>.</li>
<li>A folder that looks empty is usually the view filter. View → Filter Options, show all types of objects.</li>
<li>Right-click the laptop and choose Move, then select Departments → FinanceAccounting → Workstations.</li>
<li>Press F5 if the move does not show, because the console keeps the view it drew first.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>(Get-ADComputer FIN-LT14).DistinguishedName</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="users|cn=users">The laptop is not in that folder. Expand each default folder under purvexfinancial.local until you see FIN-LT14.</div>
<div class="ad-miss" data-guess="financeaccounting|workstations|finance">That is where the laptop belongs now. Report the folder it was sitting in before you moved it.</div>
<div class="ad-miss" data-guess="domain-controllers">That folder holds only domain controllers. Expand the other default folders until you see FIN-LT14.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{computers}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Finance drive maps and security settings come from policy linked to the Finance OU. A laptop left in the default container misses all of them, including any screen-lock or hardening rules.</p>
</div>
<div>
<span>What to do</span>
<p>To prevent this, move new computers into their department's Workstations OU as soon as they join. Admins can also point new joins at a better default OU with the <code>redircmp</code> command.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-25" data-attempts="0">
<span class="ad-mission__num">Ticket 10 · Apply it · INC-1063 · Low</span>
<h4>A Workstation Nobody Uses</h4>
<p><strong>Riley Kwan · Operations · 1:30 PM</strong><br>"We're tidying up our asset list. One of the Operations machines in the directory went back to the leasing company months ago but it still looks active. Can you close it off properly?"</p>
<p><strong>Task:</strong> Find the dormant Operations workstation and read its Description, then disable the computer object without deleting it.<br>Report the ticket number written in the Description.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for A Workstation Nobody Uses" placeholder="a ticket number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{CTF-TICKET-201}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Computers live in OUs just as users do, and this one is in the Operations department's Workstations folder.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Expand Departments, Operations, Workstations.</li>
<li>Open the computer Properties and read the Description on the General tab.</li>
<li>Right-click it and choose Disable Account, but do not delete it.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADComputer OPS-WKS03 -Properties Description,LastLogonDate | Select-Object Name,Description,LastLogonDate,Enabled</code></li>
<li><code>Get-ADComputer OPS-WKS03 | Disable-ADAccount</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="ops-wks03">That is the computer name. The ticket number is written in its Description.</div>
<div class="ad-miss" data-guess="wm-wks07">WM-WKS07 belongs to Wealth Management and is still in use. Look in the Operations Workstations folder.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{CTF-TICKET-201}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A computer object that nobody uses keeps its place in the domain, so a machine that left the building still has an account that can authenticate. Old objects are also a good place for an attacker to hide: a name on the list that nobody questions, because it has always been there.</p>
</div>
<div>
<span>What to do</span>
<p>Disable it rather than deleting it, which keeps the record in case someone later asks what happened to the asset. Only delete it after a waiting period, once you are sure nothing depended on it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-16" data-attempts="0">
<span class="ad-mission__num">Ticket 11 · Apply it · INC-1052 · High</span>
<h4>Share Will Not Open by Name</h4>
<p><strong>Riley Kwan · Operations · 8:05 AM</strong><br>"None of us can open the shared drive at \\files this morning. Typing the server's IP address works but the name times out."</p>
<p><strong>Task:</strong> Find what the name <code>files</code> resolves to, and correct its DNS record so it points at the domain controller that hosts the shares.<br>Report the wrong address the record held.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Share Will Not Open by Name" placeholder="IP address" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{192.0.2.50}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>When the IP address works but the name doesn't, the network itself is fine, which tells you the problem is name resolution.</p>
<ul>
<li>On the domain controller run <code>Resolve-DnsName files</code> and note the address it returns.</li>
<li>Run <code>ipconfig</code> to see the domain controller's own IPv4 address.</li>
<li>Open DNS Manager with Win+R and <code>dnsmgmt.msc</code>, then go to Forward Lookup Zones → <code>purvexfinancial.local</code>.</li>
<li>Open the <code>files</code> host record and change its address to the domain controller's address.</li>
<li>Press F5 in DNS Manager, then run <code>Clear-DnsClientCache</code>. The old address sits in the local cache and makes a correct fix look wrong.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Test-NetConnection files -Port 445</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="@dcip">That is the domain controller's own address, which the record should hold after your fix. Report the wrong address it held before.</div>
<div class="ad-miss" data-guess="192.0.2.80">That address belongs to the payroll record. Report the address the files record held.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{192.0.2.50}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Every device that asked for <code>files</code> was sent to an address where no server exists, so one wrong record took the shared drive away from the whole firm, even though the server itself never went down.</p>
</div>
<div>
<span>What to do</span>
<p>Point the record back at the server that hosts the shares and confirm the name resolves. Once it does, find out who changed the record and why.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-17" data-attempts="0">
<span class="ad-mission__num">Ticket 12 · Apply it · INC-1053 · High</span>
<h4>Vendor Remote Access Left Open</h4>
<p><strong>Alex Rivera · IT · 9:30 AM</strong><br>"Northwind Advisory finished its support work last week. While it ran, we opened remote access on the domain controller so their engineer could connect from home. Can you close that, and tell me which port it opened so I can note it in the vendor file?"</p>
<p><strong>Task:</strong> Find the inbound firewall rule on the domain controller that was opened for the vendor and disable it.<br>Leave the built-in Remote Desktop rules alone, and report the port the vendor rule allowed.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Vendor Remote Access Left Open" placeholder="port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{3389}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Temporary rules usually carry a name or description that mentions the vendor. Once you've found it, check who the rule allows in, as well as which port it opens.</p>
<ul>
<li>Open Windows Defender Firewall with Advanced Security with Win+R and <code>wf.msc</code>.</li>
<li>Select Inbound Rules and sort by Name or Group to find the vendor rule.</li>
<li>Read its Protocols and Ports and its Scope tabs, then right-click the rule and choose Disable Rule.</li>
<li>Leave the built-in Remote Desktop rules enabled, because disabling those closes the port you are connected through.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-NetFirewallRule -Direction Inbound -Enabled True | Where-Object DisplayName -like "*Vendor*"</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="tcp|udp">That is the protocol. Report the port number from the rule's Protocols and Ports tab.</div>
<div class="ad-miss" data-guess="any">Any is the rule's scope and the reason it is dangerous. Report the local port number it allowed.</div>
<div class="ad-miss" data-guess="#">Read Local port on the vendor rule's Protocols and Ports tab. The built-in Remote Desktop rules are not the vendor rule.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{3389}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The rule let any address on the internet try Remote Desktop against the domain controller, and exposed RDP is one of the most common ways ransomware crews get in.</p>
</div>
<div>
<span>What to do</span>
<p>Disable the rule, and keep it as a record of the change. The lasting lesson is that temporary access should always come with an end date that someone checks.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-18" data-attempts="0">
<span class="ad-mission__num">Ticket 13 · Apply it · INC-1054 · Medium</span>
<h4>Screens That Never Lock</h4>
<p><strong>Morgan Lee · Compliance · 3:40 PM</strong><br>"Finance screens are supposed to lock after ten minutes, but every one we tested stayed open over lunch. Operations staff say theirs lock sooner than they'd like. Can you fix it, and tell me which department the lock policy was on so I can write up the finding?"</p>
<p><strong>Task:</strong> Find the screen lock GPO and link it to the Finance and Accounting OU, then remove its link from the wrong department.<br>Note where it was linked before you change anything, and report that OU's name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Screens That Never Lock" placeholder="OU name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{operations}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A GPO only applies where it's linked, and its Scope tab lists every one of those places.</p>
<ul>
<li>Open Group Policy Management with Win+R and <code>gpmc.msc</code>.</li>
<li>Expand Group Policy Objects, select the screen lock GPO and read its Scope tab.</li>
<li>Right-click the FinanceAccounting OU and choose Link an Existing GPO.</li>
<li>Under the wrong OU, right-click the GPO's link and choose Delete to remove only the link.</li>
<li>Delete the link under the OU, never the policy under Group Policy Objects. Deleting the policy removes it everywhere and there is nothing left to link.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-GPInheritance -Target "OU=FinanceAccounting,OU=Departments,DC=purvexfinancial,DC=local"</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="financeaccounting|finance|finance-and-accounting">That is where the GPO belongs now. Report the OU the link was on before your fix.</div>
<div class="ad-miss" data-guess="departments">The link sat on a single department OU. Read the Links list on the GPO's Scope tab.</div>
<div class="ad-miss" data-guess="it|compliance|wealthmanagement">Read the Links list on the screen lock GPO's Scope tab and report the OU it shows.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{operations}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An unlocked Finance screen lets anyone walking past reach payroll and client records. In other words, the control existed on paper but never applied to the people it was written for.</p>
</div>
<div>
<span>What to do</span>
<p>To fix it, link the GPO where the Finance accounts live and remove the stray link. Then test one Finance workstation yourself before you tell Audit it is fixed.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-19" data-attempts="0">
<span class="ad-mission__num">Ticket 14 · Apply it · INC-1055 · Critical</span>
<h4>The Invoice Nobody Saved</h4>
<p><strong>Jordan Ellis · Finance and Accounting · 7:50 AM</strong><br>"There's a new invoice on our Finance share that nobody remembers saving. I double-clicked it to check the amount and nothing happened."</p>
<p><strong>Task:</strong> Find the suspicious file in <code>C:\PurveX\Shares\Finance</code> on the domain controller and move it to <code>C:\PurveX\Quarantine</code> without opening it.<br>Report its full file name with every extension.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Invoice Nobody Saved" placeholder="full file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{invoice_0923.pdf.exe}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Windows hides known file extensions by default, which lets a program pass for a document, so check the Type column and the modified time along with the name.</p>
<ul>
<li>Open File Explorer and go to <code>C:\PurveX\Shares\Finance</code>.</li>
<li>On the View menu, turn on File name extensions and compare the files.</li>
<li>Cut the suspicious file and paste it into <code>C:\PurveX\Quarantine</code> without opening it.</li>
<li>Use Cut rather than Copy. A copy leaves the file on the share and the ticket stays open.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ChildItem C:\PurveX\Shares\Finance | Select-Object Name, Length, LastWriteTime</code></li>
<li>Record a hash before moving the file: <code>Get-FileHash 'C:\PurveX\Shares\Finance\Invoice_0923.pdf.exe' -Algorithm SHA256</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="invoice_0923.pdf|invoice_0923|invoice-0923.pdf">Windows is hiding at least one extension. Turn on File name extensions on the View menu and type the whole name.</div>
<div class="ad-miss" data-guess="invoice_0923.exe">Type every extension in the name in the order it appears.</div>
<div class="ad-miss" data-guess="q3-budget-summary.csv|vendor-contacts.csv">That file is an expected Finance export. Compare the extensions and modified times of the other files.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Invoice_0923.pdf.exe}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A program named to look like a PDF can trick someone into running it. Because Jordan double-clicked the file, treat the event as possible execution: identify the laptop and report it for endpoint triage. Quarantining the shared copy does not undo any execution or prove the laptop is clean.</p>
</div>
<div>
<span>What to do</span>
<p>Quarantine the shared copy without opening it. Before moving it, record its full path, timestamps, size, and SHA-256 if your procedure allows; preserve the original metadata and follow the approved evidence-handling process. Escalate the user's laptop for triage and include the file name, timestamp, hash, and who opened it. Thank Jordan for reporting it promptly; a blame-free reporting culture helps surface incidents sooner.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-23" data-attempts="0">
<span class="ad-mission__num">Ticket 15 · Apply it · INC-1061 · Medium</span>
<h4>The Security Log Runs Out</h4>
<p><strong>Priya Nair · IT · 4:05 PM</strong><br>"I went looking for a sign-in from last week and the Security log doesn't go back that far any more. It seems to be overwriting itself after a couple of days."</p>
<p><strong>Task:</strong> Raise the Security log maximum size on the domain controller to at least 512 MB.<br>Report the size in MB it was set to before you changed it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Security Log Runs Out" placeholder="a number of MB" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{128}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Read the old size before you change it, because once it's raised, the original value is gone.</p>
<ul>
<li>Open Event Viewer with Win+R and <code>eventvwr.msc</code>.</li>
<li>Expand Windows Logs, right-click <strong>Security</strong> and choose Properties.</li>
<li>Note the current maximum log size, then raise it to 524288 KB or more.</li>
<li>Leave the policy as overwrite as needed, so the log never stops accepting events.</li>
</ul>
<p>In PowerShell, which reports bytes:</p>
<ul>
<li><code>Get-WinEvent -ListLog Security | Select-Object MaximumSizeInBytes</code></li>
<li><code>Limit-EventLog -LogName Security -MaximumSize 512MB</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="512|1024">That is the size you set it to. The ticket asks what it was before.</div>
<div class="ad-miss" data-guess="134217728|131072">Convert it to whole megabytes and report the number on its own.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{128}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>How quickly a Security log fills depends on event volume and the audit policy; 128 MB may retain very different periods on different domain controllers. Check the oldest available event and the log's actual overwrite behavior, then size local retention against expected volume. Increasing the maximum is a useful local buffer, not a substitute for centralized collection.</p>
</div>
<div>
<span>What to do</span>
<p>Raise the size, but treat it as a local retention improvement. Configure and monitor centralized event collection so investigations can use records beyond the local log window; protect the collector and verify that events are arriving.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-15" data-attempts="0">
<span class="ad-mission__num">Ticket 16 · Stretch · INC-1051 · High</span>
<h4>Group Cannot Open the Share</h4>
<p><strong>Jordan Ellis · Finance and Accounting · 11:05 AM</strong><br>"IT created a Finance Reports group last week so our team could read the reports share. Devon and I are both in it, but neither of us can open the share. Can you fix it without dropping anyone, and confirm how many people the group has?"</p>
<p><strong>Task:</strong> Find why <code>Finance Reports</code> grants no access and fix the group without changing its members.<br>Report how many members it has.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Group Cannot Open the Share" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{2}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Only one kind of group can grant permissions, so check the Group type on the General tab.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Expand AccessLevels and open <code>Finance Reports</code>.</li>
<li>On the General tab, change Group type from Distribution to Security and click Apply.</li>
<li>Reopen the group and confirm the General tab now reads Security.</li>
<li>Count the entries on the Members tab.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Set-ADGroup "Finance Reports" -GroupCategory Security</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="security|distribution">That explains the fault. Report how many members the group has as a number.</div>
<div class="ad-miss" data-guess="#">Count the entries on the Members tab of Finance Reports. Changing the group type does not change who is in it.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{2}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A distribution group is for email and cannot grant access, so every permission set on it did nothing. That matters beyond the inconvenience, because people blocked from files they need start looking for workarounds that skip security.</p>
</div>
<div>
<span>What to do</span>
<p>The fix is to convert the group to a Security group, keeping its members, and then confirm the share permission names the group.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-20" data-attempts="0">
<span class="ad-mission__num">Ticket 17 · Stretch · INC-1056 · High</span>
<h4>Payroll Works for Some People</h4>
<p><strong>Devon Brooks · Compliance · 1:20 PM</strong><br>"The payroll portal at payroll.purvexfinancial.local opens fine for me. Morgan next to me gets a timeout though it sometimes loads after a few refreshes. This started after IT moved payroll to a new server last month, and nobody's sure the old server was ever fully retired."</p>
<p><strong>Task:</strong> Find why the name <code>payroll</code> resolves differently between attempts, and remove the stale record so the name points only at the domain controller.<br>In this lab, the domain controller stands in for the new payroll server.<br>Report the stale record's address.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Payroll Works for Some People" placeholder="IP address" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{192.0.2.80}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>When a name has multiple A records, resolvers can return more than one address and clients may select or cache different answers. If one address belongs to a retired server, some connection attempts can fail while others work; test each address rather than assuming a fixed rotation.</p>
<ul>
<li>On the domain controller run <code>Resolve-DnsName payroll</code> and look at how many addresses come back.</li>
<li>Run <code>ipconfig</code> to find the domain controller's own address, then test the other one with <code>Test-NetConnection</code>.</li>
<li>Open DNS Manager with Win+R and <code>dnsmgmt.msc</code>, then go to Forward Lookup Zones → <code>purvexfinancial.local</code>.</li>
<li>Two rows are named payroll. Read the Data column and delete only the one holding the address that no longer answers.</li>
<li>Clients cache answers, so <code>ipconfig /flushdns</code> clears the old address from a machine that still has it.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-DnsServerResourceRecord -ZoneName purvexfinancial.local -Name payroll -RRType A</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="@dcip">That is the domain controller's address, which is the record to keep. Report the address of the record you removed.</div>
<div class="ad-miss" data-guess="192.0.2.50">That address belongs to the files record. Report the second address that payroll returned.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{192.0.2.80}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The retired server's record survived the migration, so clients could still receive an address that no longer serves payroll. Resolver behavior and caching mean the failure rate is not necessarily one in every two attempts. Test the remaining record from affected clients and confirm service health before closing the ticket.</p>
</div>
<div>
<span>What to do</span>
<p>Delete the stale record, and flush the cache on any client that still fails. Going forward, removing old records should be part of every server migration, and DNS scavenging can catch the ones people forget.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-21" data-attempts="0">
<span class="ad-mission__num">Ticket 18 · Stretch · INC-1059 · High</span>
<h4>Nothing Stops Password Guessing</h4>
<p><strong>Priya Nair · IT · 9:40 AM</strong><br>"Our insurer sent a security questionnaire and one question is whether accounts lock after repeated failed sign-ins. I don't think ours do at all. Can you confirm and sort it if not?"</p>
<p><strong>Task:</strong> Set a domain lockout policy that locks an account after 10 wrong passwords or fewer, for at least 15 minutes, with the count resetting no sooner than 15 minutes.<br>Report the event ID a domain controller writes when an account is locked out.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Nothing Stops Password Guessing" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4740}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Account lockout is set in the Default Domain Policy, rather than on individual accounts.</p>
<ul>
<li>Open Group Policy Management with Win+R and <code>gpmc.msc</code>.</li>
<li>Expand the domain, right-click <code>Default Domain Policy</code> and choose Edit.</li>
<li>Go to Computer Configuration → Policies → Windows Settings → Security Settings → Account Policies → Account Lockout Policy.</li>
<li>Set the threshold to 10 or fewer, and both the duration and the reset counter to 15 minutes or more.</li>
<li>Run <code>gpupdate /force</code>, then confirm with <code>Get-ADDefaultDomainPasswordPolicy</code>.</li>
</ul>
<p>A duration of 0 means an administrator has to unlock the account by hand. That's actually stricter, but this ticket wants a number of minutes, so use 15 or more.</p>
<p>In PowerShell:</p>
<ul>
<li><code>Set-ADDefaultDomainPasswordPolicy -Identity purvexfinancial.local -LockoutThreshold 10 -LockoutDuration 00:15:00 -LockoutObservationWindow 00:15:00</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4625">4625 is a failed sign-in. The lockout itself has its own event.</div>
<div class="ad-miss" data-guess="4624|4767">4624 is a successful sign-in and 4767 is an unlock. Look for the event written when the account is locked.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4740}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Without a lockout, an attacker can try passwords against one account forever, and nothing stops them or even records that it happened. Most accounts broken into this way had passwords that fall within a few thousand guesses, which only takes minutes.</p>
</div>
<div>
<span>What to do</span>
<p>Set a threshold that stops guessing without locking out real people on a bad morning, with ten tries and a fifteen-minute lock as the usual balance. Then watch for event 4740, so a wave of lockouts is visible as soon as it starts.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tq-22" data-attempts="0">
<span class="ad-mission__num">Ticket 19 · Stretch · INC-1060 · High</span>
<h4>No Record of What Ran</h4>
<p><strong>Devon Brooks · Compliance · 2:15 PM</strong><br>"We were asked which programs ran on the domain controller last Tuesday and nobody can answer. I was told the information is simply not being collected. If that's right we need it turned on before the next review."</p>
<p><strong>Task:</strong> Turn on auditing so the domain controller records every process that starts.<br>Report the event ID that records a new process.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for No Record of What Ran" placeholder="an event ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4688}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You'll find this under the advanced audit subcategories, rather than among the nine basic categories.</p>
<ul>
<li>Open Group Policy Management with Win+R and <code>gpmc.msc</code>, then edit <code>Default Domain Controllers Policy</code>.</li>
<li>Go to Computer Configuration → Policies → Windows Settings → Security Settings → Advanced Audit Policy Configuration → Audit Policies → Detailed Tracking.</li>
<li>Open <strong>Audit Process Creation</strong>, tick Configure, and tick Success.</li>
<li>Run <code>gpupdate /force</code>, then confirm with <code>auditpol /get /subcategory:"Process Creation"</code>.</li>
<li>Start any program and look for the new event in the Security log.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4689">4689 is a process ending. This ticket is about one starting.</div>
<div class="ad-miss" data-guess="4624|4625">Those are sign-ins. Detailed Tracking records programs, not logons.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4688}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Without process auditing, an investigation can see that someone signed in but not what they ran afterwards, and that second half is what tells you whether anything bad happened. Turning it on after an incident will not recover the week you needed.</p>
</div>
<div>
<span>What to do</span>
<p>Turn on Process Creation for success, and keep it on. It is also worth asking about a second setting that adds the command line to the event, because a process name without its arguments often hides what ran.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="tq-24" data-attempts="0">
<span class="ad-mission__num">Ticket 20 · Stretch · INC-1062 · High</span>
<h4>Admins Under the Same Rules as Everyone</h4>
<p><strong>Alex Rivera · IT · 10:20 AM</strong><br>"The audit flagged that our administrator accounts follow the same password rules as every other user. They want the accounts that can change the domain held to something stronger."</p>
<p><strong>Task:</strong> Apply a fine-grained password policy of at least 16 characters, which locks after 5 wrong passwords or fewer, to the IT administrators group.<br>Report the name of the group you applied it to.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Admins Under the Same Rules as Everyone" placeholder="a group name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{IT Admins}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The domain password policy applies to everyone, so a second, stricter policy for one group needs a Password Settings Object.</p>
<ul>
<li>Open Active Directory Administrative Center with Win+R and <code>dsac.exe</code>.</li>
<li>Go to System → Password Settings Container → New → Password Settings.</li>
<li>Give it a name and a precedence, set the minimum length to 16, and set the lockout threshold to 5 or fewer.</li>
<li>Under Directly Applies To, add the group holding the IT administrators.</li>
<li>Confirm with <code>Get-ADFineGrainedPasswordPolicy -Filter *</code>.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>New-ADFineGrainedPasswordPolicy -Name "Admin Password Policy" -Precedence 10 -MinPasswordLength 16 -LockoutThreshold 5 -LockoutDuration 00:30:00 -LockoutObservationWindow 00:30:00</code></li>
<li><code>Add-ADFineGrainedPasswordPolicySubject "Admin Password Policy" -Subjects "IT Admins"</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="domain admins|server admins">That group exists, but this ticket asks for the IT administrators group in this domain. Check the AccessLevels folder.</div>
<div class="ad-miss" data-guess="it users">IT Users is the standard access group for the department. The ticket is about the elevated one.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{IT Admins}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An administrator account that falls to a guessed password hands over the whole domain, not just one mailbox. Holding those accounts to the same rules as everyone else makes the most valuable accounts just as cheap to break as the rest.</p>
</div>
<div>
<span>What to do</span>
<p>Apply a stricter policy to the admin group, then check that it took effect by reading the resultant policy on one of those accounts. A policy that exists but applies to nobody is the common mistake here.</p>
</div>
</div>
</div>
</div>
