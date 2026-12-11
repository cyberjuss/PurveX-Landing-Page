<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Weekend Incident Report</h3>
<p class="ad-brief__ask">Can you find the three things that went wrong at PurveX Financial over the weekend and name the part of the CIA triad each one broke?</p>
<p>It's 8:15 AM on Monday, and three tickets are already waiting.</p>
<ul>
<li>Wealth Management client data turned up where it should not be</li>
<li>Finance thinks a file of wire approvals was changed</li>
<li>Nobody in the firm can open a file share</li>
</ul>
<p>Work all three on your domain controller.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 10 solved</span>
</div>

<div class="ad-mission" data-id="w1-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · Confidentiality · High · INC-1090</span>
<h4>Close the Exposed Client Export</h4>
<p><strong>Sam Whitfield · Wealth Management · 8:15 AM</strong><br>"Someone in Operations just asked why our client list is in their share.<br>Those are our clients' account numbers and balances.<br><br>Can you find it and get it back where it belongs?"</p>
<p><strong>Task:</strong> Find the Wealth Management client export in the Operations share and move it into the Wealth Management share.<br>Report how many client records were exposed.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close the Exposed Client Export" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{12}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The lab's department shares live under <code>C:\PurveX\Shares</code>. Look in Operations for a file that plainly belongs to another department, and count the client rows, not the header.</p>
<ul>
<li>Open File Explorer and go to <code>C:\PurveX\Shares\Operations</code>.</li>
<li>Open the client export and count the rows that hold a client.</li>
<li>Move the file, don't copy it, into <code>C:\PurveX\Shares\WealthManagement</code>.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>(Import-Csv C:\PurveX\Shares\Operations\WM_Client_Export.csv).Count</code></li>
<li><code>Move-Item C:\PurveX\Shares\Operations\WM_Client_Export.csv C:\PurveX\Shares\WealthManagement\</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="13">That count includes the header line, which names the columns rather than a client. Count the client rows only.</div>
<div class="ad-miss" data-guess="#">Count the rows that each hold one client, below the header.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{12}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Nothing was deleted and nothing was changed, yet twelve clients' account numbers and balances were readable by a whole department with no reason to see them. That's a confidentiality failure, and the harm happened the moment anyone opened the file, which is why moving it now limits the damage but can't undo it.</p>
</div>
<div>
<span>What to do</span>
<p>Move the file to the share that only Wealth Management can read, then find out who opened it while it was exposed. Client data at a financial firm usually means a report to Compliance, even when the reader was a colleague.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w1-04" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 02 · Warm-up · Vulnerabilities and Threats · INC-1090</span>
<h4>Weakness or Threat?</h4>
<p><strong>Alex Rivera · IT · 8:24 AM</strong><br>"I'm writing up the client export for Compliance.<br><br>Which of these describes it correctly?"<br><strong>A</strong> The vulnerability is client data stored where Operations can read it and the threat is anyone using an Operations account like a curious colleague or an attacker who stole one<br><strong>B</strong> The vulnerability is the Operations staff and the threat is the client file<br><strong>C</strong> The vulnerability is the CSV file format and the threat is Wealth Management</p>
<p><strong>Task:</strong> Select the correct description and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Weakness or Threat?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A vulnerability is a weakness in a system or process. A threat is something or someone that could take advantage of it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">People aren't the weakness here, and a file can't act on its own. Ask which part is the flaw and which part could exploit it.</div>
<div class="ad-miss" data-guess="c">The file format did nothing wrong, and Wealth Management owns the data. Look for the flaw in where the data was stored.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Getting the two apart tells you what you can actually fix, since you can't remove every curious colleague or stolen password, but you can remove the weakness by keeping client data where only its own department can reach it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w1-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Availability · High · INC-1090</span>
<h4>Bring the File Shares Back</h4>
<p><strong>Priya Nair · IT · 8:31 AM</strong><br>"The phones haven't stopped.<br>Nobody on the fourth floor (the office network at 10.250.40.0/24) can open a file share this morning in any department.<br>The files are still on the server and the only thing that happened this weekend was a maintenance window.<br><br>If the data never moved, what could take every share on that floor dark at once?"</p>
<p><strong>Task:</strong> Find the firewall rule the weekend's maintenance left on the domain controller and switch it off.<br>Report the port it was blocking.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Bring the File Shares Back" placeholder="a port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{445}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>File shares on Windows use SMB. Look for an inbound rule that blocks rather than allows, with a name that sounds like maintenance. Its Scope tab shows which network it blocks.</p>
<ul>
<li>Open Windows Defender Firewall with Advanced Security with Win+R and <code>wf.msc</code>.</li>
<li>Open Inbound Rules, sort by Action, and look at the rules that Block.</li>
<li>Open the maintenance rule, read its port on the Protocols and Ports tab, then right-click it and choose Disable Rule.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-NetFirewallRule -Direction Inbound -Action Block | Select-Object DisplayName, Enabled</code></li>
<li><code>Get-NetFirewallRule -DisplayName "PurveX Maint*" | Get-NetFirewallPortFilter</code></li>
<li><code>Disable-NetFirewallRule -DisplayName "PurveX Maint - Block File Sharing"</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="3389">That's Remote Desktop, which is still working. File shares use a different port.</div>
<div class="ad-miss" data-guess="139|137|138">That's the older NetBIOS route. Read the port the maintenance rule blocks.</div>
<div class="ad-miss" data-guess="#">Open the maintenance rule's Protocols and Ports tab and read its local port.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{445}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Every file was still intact and still private. The work just stopped, because one forgotten rule blocked SMB on port 445 for a whole floor of the firm. That's an availability failure, and its cost is every hour that every department couldn't reach its own files.</p>
</div>
<div>
<span>What to do</span>
<p>Disable the rule, confirm a share opens, and add a step to the maintenance checklist that removes temporary rules before the window closes. A change that's never undone is one of the most common ways availability fails.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w1-02" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · Integrity · Critical · INC-1090</span>
<h4>Catch the Altered Wire</h4>
<p><strong>Jordan Ellis · Finance · 8:40 AM</strong><br>"I approved November's wires on Friday and saved the file's SHA-256 hash next to it like always.<br>The file looks fine to me but I'd like it verified before the wires go out at noon.<br><br>Can you check it against what I signed off?"</p>
<p><strong>Task:</strong> Prove whether <code>Wire_Approvals_Nov.csv</code> in the Finance share still matches the hash Jordan saved.<br>If it doesn't, restore the approved copy from <code>C:\PurveX\Archive</code>.<br>Report the Wire ID that was altered.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Catch the Altered Wire" placeholder="a Wire ID" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{WR-2203}" data-accept="2203">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A hash changes completely if even one character in the file changes, so a mismatch proves the file was altered. Comparing it line by line with the approved copy shows you where.</p>
<ul>
<li>In PowerShell, run <code>Get-FileHash C:\PurveX\Shares\Finance\Wire_Approvals_Nov.csv</code> and compare the Hash value it prints with the one saved in <code>Wire_Approvals_Nov.sha256</code> (open that file in Notepad to read it). A mismatch proves the file changed.</li>
<li>Run <code>Compare-Object (Get-Content C:\PurveX\Archive\Wire_Approvals_Nov.csv) (Get-Content C:\PurveX\Shares\Finance\Wire_Approvals_Nov.csv)</code>. It prints the one line that differs between the two files. The Wire ID is the first value on that line.</li>
<li>Run <code>Copy-Item C:\PurveX\Archive\Wire_Approvals_Nov.csv C:\PurveX\Shares\Finance\ -Force</code> to restore the approved version, then hash the Finance file again to confirm it now matches.</li>
</ul>
<p>In PowerShell, the same three steps in a row:</p>
<ul>
<li><code>(Get-FileHash C:\PurveX\Shares\Finance\Wire_Approvals_Nov.csv).Hash; Get-Content C:\PurveX\Shares\Finance\Wire_Approvals_Nov.sha256</code></li>
<li><code>Compare-Object (Get-Content C:\PurveX\Archive\Wire_Approvals_Nov.csv) (Get-Content C:\PurveX\Shares\Finance\Wire_Approvals_Nov.csv)</code></li>
<li><code>Copy-Item C:\PurveX\Archive\Wire_Approvals_Nov.csv C:\PurveX\Shares\Finance\ -Force</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="contoso-data-feeds|contoso">That's the beneficiary on the altered line. Report its Wire ID, the first value on that line.</div>
<div class="ad-miss" data-guess="wr-2201|wr-2202|wr-2204|2201|2202|2204">That wire matches the approved copy. Compare the two files again and find the line that differs.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{WR-2203}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>WR-2203's account number was swapped, so at noon $9,800 would have gone to an account nobody approved. The file still opened, still looked tidy and still said Jordan approved it. That's an integrity failure, and only the hash Jordan saved on Friday could prove it.</p>
</div>
<div>
<span>What to do</span>
<p>Restore the approved copy, confirm the hash matches again, and hold the noon release until Finance confirms every wire with the beneficiary by phone. Then work out who could write to the Finance share over the weekend.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="w1-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 05 · Stretch · Risk · Report to the CISO · INC-1090</span>
<h4>Rank the Weekend</h4>
<p><strong>CISO · 9:30 AM</strong><br>"Looking back at 8:15 when all three tickets were open at once.<br><br>Which one should have been escalated first?"<br><strong>A</strong> The client export because client data was exposed<br><strong>B</strong> The altered wire because $9,800 was due to leave the firm at noon to an account nobody approved and a sent wire is hard to get back<br><strong>C</strong> The blocked file shares because they affected the most people</p>
<p><strong>Task:</strong> Select the ticket with the highest risk at 8:15 and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Rank the Weekend" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Score each one as likelihood times impact. Ask how certain the harm was, how soon it would land, and whether it could be undone afterwards.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">The exposure was serious, but the harm had mostly already happened by 8:15 and stayed inside the firm. Ask which harm was still about to happen and couldn't be reversed.</div>
<div class="ad-miss" data-guess="c">The outage hit the most people, but every file was intact and work resumes the moment the rule is off. Ask which harm couldn't be undone.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The altered wire carried the most certain, soonest and hardest-to-reverse harm of the three. Escalate it to Finance leadership first and work the rest alongside it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w1-06" data-attempts="0">
<span class="ad-mission__num">Ticket 06 · Apply it · Account Lifecycle · High · INC-1081</span>
<h4>The Contractor Who Should Already Be Gone</h4>
<p><strong>Alex Rivera · IT · 11:10 AM</strong><br>"HR's offboarding list from Friday has Dana Ruiz on it, a contractor whose engagement ended that afternoon.<br>Nobody checked it off over the weekend, so the account's still live.<br><br>Can you confirm and close it?"</p>
<p><strong>Task:</strong> Find <code>dana.ruiz</code>, confirm the engagement really has ended, and disable the account.<br>Report the department the account belongs to.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Contractor Who Should Already Be Gone" placeholder="a department" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{operations}" data-accept="ou=operations">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The account's own Description names the ticket and the reason it's still open. Disabling it, not deleting it, keeps the record for anyone who needs to check what Dana touched.</p>
<ul>
<li>Use Find to open <code>dana.ruiz</code> and read the Description.</li>
<li>Right-click the account and choose Disable Account.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser dana.ruiz -Properties Department | Select-Object Department</code></li>
<li><code>Disable-ADAccount dana.ruiz</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="it|wealth-management|finance">That's not the department on this account. Read Dana's own Department field.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Operations}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A contractor account is a sign-in like any other, and nothing about it expired when the contract did. Two days of live access after the reason for it ended is two days an attacker or a disgruntled former contractor could have used it, and nobody would have had cause to look.</p>
</div>
<div>
<span>What to do</span>
<p>Disable the account the moment HR marks an engagement ended, not the next time someone happens to check the list. A contractor's offboarding step belongs in the same checklist as an employee's.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w1-07" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · Account Management · Medium · INC-1082</span>
<h4>Not Actually Locked Out</h4>
<p><strong>Casey Fallon · Wealth Management · 11:20 AM</strong><br>"I can't sign in this morning, it just keeps telling me I'm locked out.<br>I didn't do anything wrong this weekend, I wasn't even online.<br><br>Can you unlock me?"</p>
<p><strong>Task:</strong> Check <code>casey.fallon</code>'s real account state before you act on the "locked out" report, then put it right so Casey can sign in again.<br>Report what the account's state actually turned out to be.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Not Actually Locked Out" placeholder="a word" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{disabled}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>"Locked out" and "disabled" are two different states with two different fixes, and a user's word for it is a symptom, not a diagnosis. Confirm which one it actually is before you act, the same as any sign-in call.</p>
<ul>
<li>Use Find to open <code>casey.fallon</code> and check the Account tab.</li>
<li>If the account is disabled, right-click it and choose Enable Account.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser casey.fallon -Properties Enabled, LockedOut | Select-Object Enabled, LockedOut</code></li>
<li><code>Enable-ADAccount casey.fallon</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="locked|lockedout">That's what Casey assumed, but the account's own state tells a different story. Read the Account tab: locked and disabled aren't the same thing, and they don't have the same fix.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{disabled}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Friday's offboarding run disabled Casey's account by mistake, most likely matched against the wrong record in the same batch that correctly caught Dana's. An active employee locked out of a real job over a clerical mix-up is exactly the kind of error that erodes trust in IT fast.</p>
</div>
<div>
<span>What to do</span>
<p>Enable the account, confirm Casey can sign in, and flag the batch process that disabled it so whoever runs the next one double-checks its list against current staff before anything is disabled.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w1-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 08 · Warm-up · CIA Triad · INC-1081</span>
<h4>How Slow Is Too Slow?</h4>
<p><strong>Priya Nair · IT · 11:35 AM</strong><br>"While you were on the contractor ticket, Monitoring flagged something else.<br>The client portal was slow most of Saturday, taking up to a minute to load a page that's usually instant.<br>Every request did eventually finish and no data was wrong."<br><strong>A</strong> Confidentiality, because a slow page might have been read by the wrong person<br><strong>B</strong> Integrity, because a slow response could have been altered in transit<br><strong>C</strong> Availability, because the service was there but not usably so for most of a day</p>
<p><strong>Task:</strong> Select which part of the CIA triad this stresses and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for How Slow Is Too Slow?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Availability isn't only "up or down." A system clients can't use in practice, even while it's technically still running, has already failed them.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Nothing says the page was seen by someone it shouldn't have been. Ask what being unusably slow all day actually took away from clients.</div>
<div class="ad-miss" data-guess="b">Every request finished correctly and no data changed. Slowness alone isn't a sign anything was altered.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{c}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A client who gives up after waiting a minute for a page has, for practical purposes, lost access, even though the portal never actually went down. Degraded performance is still an availability finding, and it deserves the same kind of investigation as an outage.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w1-09" data-attempts="0">
<span class="ad-mission__num">Ticket 09 · Apply it · Password Policy · Medium · INC-1083</span>
<h4>The Weekend Report's Forgotten Password</h4>
<p><strong>Priya Nair · IT · 12:10 PM</strong><br>"While we're reviewing the weekend, I pulled up every account that ran a job overnight.<br>One of them, <code>svc-weekend-report</code>, has an Account option set that quietly exempts it from the firm's password policy.<br>Nobody remembers when that password was last changed.<br><br>If this one leaked a year ago, would anything have forced it to change since?"</p>
<p><strong>Task:</strong> Open <code>svc-weekend-report</code>, find the Account-tab option that exempts it from the password policy, and clear it.<br>Report that option's exact name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Weekend Report's Forgotten Password" placeholder="a setting name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{password never expires}" data-accept="password-never-expires">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This is the same exemption behind any account whose password has run for months or years without anyone noticing.</p>
<ul>
<li>Use Find to open <code>svc-weekend-report</code> and go to the Account tab.</li>
<li>Under Account options, clear Password never expires.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Set-ADUser svc-weekend-report -PasswordNeverExpires $false</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="change password at next logon">That's a different option on the same tab. Report the one that exempts this account from ever expiring.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Password never expires}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A password nobody is forced to change is a password that, once leaked once, stays useful to an attacker indefinitely. Every account carrying this exemption is a standing risk that gets easier to forget about with every month it runs unchanged.</p>
</div>
<div>
<span>What to do</span>
<p>Clear the exemption, rotate the password now, and check whether any other service account on the weekend's job list shares the same setting.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="w1-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 10 · Stretch · Risk · Report to the CISO · INC-1081 · INC-1083</span>
<h4>Pick the Pattern, Not the Mistake</h4>
<p><strong>CISO · 1:00 PM</strong><br>"Looking at everything found since Monday.<br><br>Which one points to a missing process that will happen again, rather than a one-off mistake?"<br><strong>A</strong> The altered wire, a single attempt to redirect one payment<br><strong>B</strong> The contractor account left enabled after the engagement ended, because nothing stops the next contractor's offboarding from being missed too<br><strong>C</strong> The blocked file share, a maintenance rule nobody remembered to remove</p>
<p><strong>Task:</strong> Select the finding that is a process gap, not a one-off, and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Pick the Pattern, Not the Mistake" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Ask which finding is still a risk tomorrow, for a completely different account, if nothing about how the firm works changes.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">A single altered file is a real incident, but fixing this one wire approval doesn't leave the same gap open for the next one. Ask which finding will recur on its own.</div>
<div class="ad-miss" data-guess="c">A forgotten maintenance rule is a real mistake, but it's tied to one specific change window, not a standing gap in a repeated process.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The wire and the firewall rule were each fixed the moment they were found. The missing offboarding step wasn't: it will leave the next contractor's account live too, unless the checklist itself changes. That's the one worth escalating as a process finding, not just a closed ticket.</p>
</div>
</div>
</div>
</div>
