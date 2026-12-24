<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Names That Don't Exist</h3>
<p class="ad-brief__ask">Can you tell someone mapping the firm's accounts from someone guessing their passwords?</p>
<p>Overnight, Defender flagged a cluster of failed sign-ins on the domain controller. Riley Grant, the Tier 2 lead, wants to know what they are before the morning stand-up. You'll work in your own lab, in the Security log and Sysmon.</p>
<ul>
<li>Which names were tried, and whether any of them are real</li>
<li>What the failure codes say about the attacker's knowledge</li>
<li>What a later look around the domain would look like in Sysmon</li>
</ul>
<p>A ticket Riley can file without asking you a single follow-up question.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="rec-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · Failed Sign-ins · Medium · Event Viewer · INC-1073</span>
<h4>How Many Names Were Tried?</h4>
<p><strong>Defender · Sign-ins for unknown accounts · 2:07 AM</strong><br>"Several sign-in attempts on the domain controller used account names that are not in the directory."</p>
<p><strong>Task:</strong> Filter the Security log to failed sign-ins and find the ones for accounts that do not exist.<br>Report how many different names were tried.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for How Many Names Were Tried?" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{4}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Every failure is event 4625, but only some of them are for names that do not exist. The Sub Status field tells them apart.</p>
<ul>
<li>Run the Get-WinEvent command from Tools You'll Use to list every 4625 with its Account and SubStatus.</li>
<li>Look for the Sub Status that means "no such user", from Reading a Failed Sign-In.</li>
<li>Count the different names with that code, not the rows.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="6">Those are real accounts with the wrong password, a different batch with a different code. Count only the names that do not exist.</div>
<div class="ad-miss" data-guess="10|11|12">That counts every failure in the log. Keep only the ones whose Sub Status says the user does not exist.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{4}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Four names, each tried once, is the shape of someone testing which usernames exist. Nobody at the firm forgets a username they never had, so these failures did not come from a confused employee. Counting names rather than rows is the habit that matters here, because an attacker may try a name more than once and the question Riley cares about is how many accounts were targeted.</p>
</div>
<div>
<span>What to do</span>
<p>Write the names down. They tell you what the attacker expects to find at a firm like this one, which is the next thing to look at.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rec-02" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · Status Codes · Medium · Event Viewer · INC-1073</span>
<h4>Read the Reason</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:05 AM</strong><br>"Before I call this reconnaissance in the ticket, I want the code that proves those accounts were never real, not just that the sign-ins failed."</p>
<p><strong>Task:</strong> Open one of those failures in Event Viewer.<br>Report the Sub Status code it carries.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Read the Reason" placeholder="a code like 0x..." autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{0xC0000064}" data-accept="C0000064">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A failed sign-in has two status fields. One gives the general result and the other gives the specific reason.</p>
<ul>
<li>In Event Viewer, filter the Security log to 4625 and open a failure for one of the made-up names.</li>
<li>On the Details tab, under Friendly View, find Failure Information.</li>
<li>Read Sub Status, not Status.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="0xC000006D|C000006D">That is the Status field, which only says the sign-in failed. Riley wants the reason, which is in Sub Status.</div>
<div class="ad-miss" data-guess="0xC000006A|C000006A">That code means the account exists and the password was wrong. You have opened one of the other batch. Pick a failure for a name that is not in the directory.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{0xC0000064}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>0xC0000064 means the domain controller looked for the account and found nothing. That one code is what lets you write "reconnaissance" in the ticket instead of "failed logons", because it proves the attacker was still working out who exists. The Status field above it says 0xC000006D for almost every bad sign-in, which is why analysts learn to read past it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rec-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Verify · Medium · PowerShell · INC-1073</span>
<h4>Trust the Directory, Not the Code</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:20 AM</strong><br>"Codes can be misread. Before this goes in the ticket, check the directory itself for each of those names."</p>
<p><strong>Task:</strong> Look up each of the guessed names in Active Directory.<br>Report how many of them exist.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Trust the Directory, Not the Code" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{0}" data-accept="none|zero">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A lookup that finds nothing returns nothing, so a filter search is clearer than looking up one identity and waiting for an error.</p>
<ul>
<li>For each name, run <code>Get-ADUser -Filter "SamAccountName -eq 'name'"</code>, swapping in the name.</li>
<li>A result means the account exists. No output means it does not.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="4">That is how many were tried. Look each one up in the directory and count the ones that come back.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{0}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The log and the directory agree that none of the four names exist. Checking a second source before you write something down is a habit Tier 2 will notice, because it means your ticket can be trusted without being re-done. It also tells you no real account was at risk from this batch, which keeps the response proportionate.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rec-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · Logon Types · Medium · Event Viewer · INC-1073</span>
<h4>Network or Keyboard?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:30 AM</strong><br>"If someone was sitting at the domain controller typing these names, we have a much bigger problem than reconnaissance. How did they arrive?"</p>
<p><strong>Task:</strong> Read the Logon Type on the failures for the made-up names.<br>Report the number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Network or Keyboard?" placeholder="a logon type number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{3}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Logon Type sits near the top of the event's Friendly View, and the Get-WinEvent table from Tools You'll Use already has a column for it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="2">Type 2 is someone at the keyboard. Read the value on the events themselves.</div>
<div class="ad-miss" data-guess="10">Type 10 is Remote Desktop. Read the value on the events themselves.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{3}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Logon Type 3 is a network sign-in, the kind a program makes when it authenticates to a server, which is how name-testing tools work. Nobody sat at the domain controller. Riley can rule out the worst case and treat this as research from elsewhere on the network, which is what the rest of the evidence says too.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rec-05" data-attempts="0">
<span class="ad-mission__num">Ticket 05 · Apply it · Status Codes · High · PowerShell · INC-1072</span>
<h4>The Other Batch</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:45 AM</strong><br>"You mentioned a second set of failures in the same log. If those are real accounts, this isn't only research any more. Tell me what the failures on them say."</p>
<p><strong>Task:</strong> Find the failed sign-ins against accounts that do exist.<br>Report the Sub Status code they share.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Other Batch" placeholder="a code like 0x..." autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{0xC000006A}" data-accept="C000006A">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the same table as before. The other batch is real accounts, each tried once.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="0xC0000064|C0000064">That is the code for the made-up names. Look at the failures on the real accounts.</div>
<div class="ad-miss" data-guess="0xC0000234|C0000234">That code is a locked account, which belongs to a different account in the log. Look at the real accounts that were each tried once.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{0xC000006A}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>0xC000006A means the account is real and the password was wrong. Real accounts, one attempt each, is password spraying, which means someone already has a list of real names and is trying a common password against all of them. That is an attempt to get in, and Week 4 is about exactly this batch. For now, the point is that one log held two different stages, and only the status codes separated them.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rec-06" data-attempts="0">
<span class="ad-mission__num">Ticket 06 · Apply it · Discovery · Medium · Sysmon · INC-1073</span>
<h4>What Asking Looks Like</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:10 AM</strong><br>"If any of this gets in, the next thing they'll do is ask the domain who the admins are. I want you to know what that looks like in Sysmon before you ever see it for real."</p>
<p><strong>Task:</strong> On your domain controller, run <code>net group "Domain Admins" /domain</code>, then find it in the Sysmon log.<br>Report the program that net.exe itself started.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What Asking Looks Like" placeholder="a program name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{net1.exe}" data-accept="net1">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Every Sysmon process event names its parent. Look for an event whose ParentImage is net.exe.</p>
<ul>
<li>Run the command in PowerShell, then run the Sysmon query from Tools You'll Use.</li>
<li>Find the event for <code>net.exe</code>, then look just above it for one whose ParentImage ends in <code>net.exe</code>.</li>
<li>Report that event's Image, the program name only.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="net.exe|net">That is the program you ran. Find the one it started in turn.</div>
<div class="ad-miss" data-guess="powershell.exe|powershell">That is the parent of net.exe. Look one step further down the chain.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{net1.exe}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>On current Windows, net.exe hands most of its work to net1.exe, so one command leaves two process events. Detections and searches that only look for net.exe catch the first and miss the second, and attackers sometimes call net1.exe directly to slip past them. Knowing the full chain means you search for both. Notice too what Sysmon gave you for free, the exact command line and the account that ran it, which is the context that decides whether a discovery command is IT doing its job or someone mapping the domain.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="rec-07" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · ATT&amp;CK · Medium · MITRE ATT&amp;CK · INC-1073</span>
<h4>Name It Precisely</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:25 AM</strong><br>"Tickets get searched by technique later. If that admin lookup ever shows up from a Finance laptop, what technique ID goes on it?"</p>
<p><strong>Task:</strong> Find the ATT&amp;CK technique for listing the members of a domain group.<br>Report its ID, including the sub-technique.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Name It Precisely" placeholder="a technique ID like T1234.001" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1069.002}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The command asks which accounts hold a permission, through group membership. Browse the Discovery tactic at <code>attack.mitre.org/tactics/TA0007</code> for the technique about permission groups, then pick its sub-technique for domain groups.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1069">That is the parent technique. Riley asked for the sub-technique too. Which kind of group was listed?</div>
<div class="ad-miss" data-guess="T1087|T1087.002">Account Discovery is close, but it covers listing accounts. This command lists the members of a permission group, which has its own technique.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1069.002}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>T1069.002 is Permission Groups Discovery: Domain Groups. Using the exact sub-technique means a search across months of tickets finds every time someone listed domain groups, and a detection engineer can tie a rule to the same ID. Precise names are what turn individual tickets into a pattern somebody can act on.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="rec-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 08 · Stretch · Escalation · Report to Tier 2 · INC-1073</span>
<h4>What Would Make It Urgent?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:40 AM</strong><br>"Good work. I'm logging the name-testing as reconnaissance and leaving it open. Tell me the one thing that should make you call me straight away."<br><strong>A</strong> A successful sign-in for any account from the same source<br><strong>B</strong> More failures for names that do not exist, tomorrow night<br><strong>C</strong> The same four names being tried a second time</p>
<p><strong>Task:</strong> Select the trigger for escalation, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What Would Make It Urgent?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Ask which of the three moves the attack to the next stage of the kill chain.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">More name-testing is more research. It is worth adding to the ticket, but nothing has worked yet.</div>
<div class="ad-miss" data-guess="c">Repeating the same names tells you nothing new, and none of them exist, so none of them can succeed.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A success is the moment research becomes access. Failures, however many, mean the attacker is still outside, while one 4624 from the same source means they are in and the case has jumped from Reconnaissance to Exploitation. Defining the trigger in advance is what lets a team leave a reconnaissance ticket open calmly instead of either ignoring it or panicking over it.</p>
</div>
<div>
<span>What to do</span>
<p>Add the source and the four names to the ticket, and note the trigger. Any successful sign-in from that source gets escalated at once.</p>
</div>
</div>
</div>
</div>
