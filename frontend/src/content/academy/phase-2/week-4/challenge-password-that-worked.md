<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Password That Worked</h3>
<p class="ad-brief__ask">Can you sort a night of failed sign-ins, find the one that worked, and close the weakness the attacker will try next?</p>
<p>Overnight the domain controller logged failures across several accounts, one lockout and a handful of successes. Riley Grant wants the pattern named, the success that matters found, and the service account that is easiest to crack taken off the table, all from your own lab's Security log.</p>
<ul>
<li>The shape of the attack and how many accounts it reached</li>
<li>The one sign-in that fits it</li>
<li>A service account that hands out RC4 tickets</li>
</ul>
<p>An exploitation finding with one account to verify and one weakness closed.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="exp-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · Password Spraying · High · Event Viewer · INC-1072</span>
<h4>One Guess Each</h4>
<p><strong>Riley Grant · Tier 2 Lead · 7:40 AM</strong><br>"Defender flagged a cluster of wrong-password failures, one per account, all from the same source. Before I call it a spray, tell me how wide it went."</p>
<p><strong>Task:</strong> Group the 4625 events by account and Sub Status. Count the accounts with exactly one wrong-password failure (Sub Status 0xC000006A).<br>Report the number of accounts.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for One Guess Each" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{6}" data-accept="six">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the grouping command in Tools You'll Use. Each spray target shows a Count of 1 next to its name and 0xC000006A. Leave out accounts with several failures, and leave out 0xC0000064, which means the name does not exist.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="10">That count includes the four names that do not exist, with 0xC0000064. Those were Week 1's reconnaissance. Count only real accounts with a wrong password.</div>
<div class="ad-miss" data-guess="7|8">Check the counts. An account with several failures was a different attack. The spray tried each target only once.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{6}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Six real accounts, one wrong password each, seconds apart: ruth.okonkwo, dmitri.volkov, ines.pelletier, hassan.aziz, clara.lindgren and femi.adeyemi. That is Password Spraying (T1110.003). One guess per account never reaches a lockout, so nobody called the help desk, and the only place this attack shows is the log you just read.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="exp-02" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · Lockouts · Medium · Event Viewer · INC-1072</span>
<h4>The Account That Locked</h4>
<p><strong>Alex Rivera · IT · 7:55 AM</strong><br>"One of the seasonal support accounts is locked this morning and its owner hasn't even started yet. Which one is it, so I know who to call?"</p>
<p><strong>Task:</strong> Find the lockout event.<br>Report the account name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Account That Locked" placeholder="a username" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{petra.lindqvist}" data-accept="petra|lindqvist">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A lockout has its own event ID, 4740. Its message names the Target Account.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="ruth.okonkwo|dmitri.volkov|ines.pelletier|hassan.aziz|clara.lindgren|femi.adeyemi|frontdesk.shared">That account had failures but never locked. Read the account name from the 4740 event itself.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{petra.lindqvist}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>petra.lindqvist was locked out before her owner had touched a keyboard, which rules out a forgotten password. Her account sits under a stricter password policy than the rest, a lockout after three failures, so attempts that would have stayed quiet elsewhere tripped it here. A lockout nobody caused is often the first visible sign of a password attack.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="exp-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Lockouts · Medium · Event Viewer · INC-1072</span>
<h4>Did It Stop at the Lock?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:05 AM</strong><br>"Her policy locks after three. If whoever this was stopped at three, it might have been a person. If they kept going, it was a tool."</p>
<p><strong>Task:</strong> Count every failed sign-in (4625) for petra.lindqvist.<br>Report the total.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Did It Stop at the Lock?" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{5}" data-accept="five">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Count by account rather than by Sub Status, because the attempts after the lock carry a different reason. Drop SubStatus from the Group-Object in the grouping command and read the Count for her name.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="3">That is how many it took to lock her out. Some attempts came after the lock and have a different reason. Count every 4625 with her name.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{5}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Five attempts against a lockout of three. The last two arrived after the account was already locked, with Status 0xC0000234, a fraction of a second apart. A person who gets locked out stops and calls the help desk. This carried on, which is the mark of automation, and it means you treat the whole night as one attacker's tool rather than several unlucky users.</p>
</div>
<div>
<span>What to do</span>
<p>Unlock petra.lindqvist only after you have confirmed with her that she did not cause it, and tell her to choose a new password at next sign-in.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="exp-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · Successful Sign-ins · Critical · Event Viewer · INC-1072</span>
<h4>The One That Got In</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:20 AM</strong><br>"Failures are the noise. Find me a success that lands right after them, on an account nobody watches."</p>
<p><strong>Task:</strong> Look for a successful sign-in (4624) within a second or two of petra.lindqvist's last failure. Ignore computer accounts, which end in $.<br>Report the account that signed in.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The One That Got In" placeholder="a username" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{svc-night-index}" data-accept="night-index|svcnight">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Note the time of petra.lindqvist's last 4625, then run the 4624 command in Tools You'll Use and look for the account whose Time matches it to the second. It is a service account, not a person.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="administrator|petra.lindqvist">That is not the sign-in that lines up with the attack. Find the 4624 timed just after her last failure.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{svc-night-index}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>svc-night-index signed in with the right password on the first try, half a second after the failures stopped. No guessing came before it, so this was not the spray working. It looks like someone who already had the password, which is a more worrying lead. Service accounts make good targets because their passwords rarely change and nobody notices when they sign in.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="exp-05" data-attempts="0">
<span class="ad-mission__num">Ticket 05 · Apply it · Logon Types · High · Event Viewer · INC-1072</span>
<h4>How Did It Sign In?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:30 AM</strong><br>"Was that someone sitting at a keyboard, or a connection from across the network? The logon type tells us."</p>
<p><strong>Task:</strong> Read the Logon Type on svc-night-index's 4624.<br>Report the number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for How Did It Sign In?" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{3}" data-accept="three|network">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The LogonType column in the 4624 command shows it. Week 1's Reading a Failed Sign-In lists what each number means.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="2">Type 2 is someone at the keyboard. Read the LogonType value on this event.</div>
<div class="ad-miss" data-guess="10">Type 10 is Remote Desktop. Read the LogonType value on this event.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{3}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Type 3 is a network sign-in, the kind a file share or a remote tool makes. The same type as every failure before it. So the account was used from across the network, the way the spray tool reached the others, and not by someone at the console. That is what an attacker with a stolen password would do.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="exp-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 06 · Apply it · Triage Decision · Critical · Active Directory Users and Computers · INC-1072</span>
<h4>Normal, or Just Explained?</h4>
<p><strong>Alex Rivera · IT · 8:45 AM</strong><br>"Hang on, svc-night-index's Description says 'Runs the nightly index maintenance job. Signs in once, outside normal hours.' Isn't that just the job running?"<br><strong>A</strong> Yes, the Description explains it, so close the ticket<br><strong>B</strong> The Description explains the hour, not the timing or the route, so confirm with the job's owner that the job ran from that source before closing<br><strong>C</strong> Disable all six spray targets straight away</p>
<p><strong>Task:</strong> Decide what the Description does and does not explain, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Normal, or Just Explained?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Description says when the account signs in. Does it say why it would sign in half a second after a password attack, over the network, from the same place?</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">An attacker who has the password would sign in exactly like the job does. The Description proves the hour is normal, not that this sign-in was the job.</div>
<div class="ad-miss" data-guess="c">None of the six got in. Their passwords held. Disabling them locks out six staff and does nothing about the account that did sign in.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Checking an account's normal is right, and here it explains part of what you saw. It does not explain the coincidence. One message to the job's owner, asking whether the job ran at that minute and from which server, settles it either way. If they say no, the password is compromised, and it gets reset and the sessions ended. That is the difference between "explained" and "verified".</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="exp-07" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · Kerberoasting · High · Event Viewer · INC-1079</span>
<h4>The Weak Ticket</h4>
<p><strong>Marcus Lee · Threat Intel · 9:10 AM</strong><br>"Whoever has a working password will Kerberoast next. That's what follows a spray almost every time. Is there a service account in the log that handed out an RC4 ticket?"</p>
<p><strong>Task:</strong> Search the 4769 events for Ticket Encryption Type 0x17.<br>Report the service account the ticket was for.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Weak Ticket" placeholder="an account name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{svc-reports}" data-accept="svc-reports$|svcreport">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the 4769 command in Tools You'll Use, which keeps only the 0x17 tickets. The Service column names the account.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="krbtgt">krbtgt tickets are sign-in tickets, not service tickets. Look at the 0x17 rows only.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{svc-reports}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>svc-reports has an SPN and allows only RC4, so anyone with any account can request its ticket and crack it offline, fast, with nothing in the log but one ordinary-looking 4769. Here the request came from the lab itself, but in a real case this row, from an account that had just signed in after a spray, would be the Kerberoasting attempt.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="exp-08" data-attempts="0">
<span class="ad-mission__num">Ticket 08 · Stretch · Hardening · Active Directory Users and Computers · INC-1079</span>
<h4>Nothing Left to Roast</h4>
<p><strong>Alex Rivera · IT · 9:30 AM</strong><br>"svc-reports? The monthly reporting job moved to the new reporting server's managed account last month. Its Description is just out of date. Nothing should be using it now."</p>
<p><strong>Task:</strong> Disable svc-reports, without deleting it, and remove its SPN, <code>REPORTS/svc-reports.purvexfinancial.local</code>. Then find the ATT&amp;CK sub-technique for the attack you just closed.<br>Report its ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Nothing Left to Roast" placeholder="a technique ID like T1234.001" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1558.003}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Disable it with <code>Disable-ADAccount svc-reports</code>, and remove the SPN with <code>setspn -D REPORTS/svc-reports.purvexfinancial.local svc-reports</code>. The technique is named in Kerberoasting.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1558">That is the parent, Steal or Forge Kerberos Tickets. Report the sub-technique.</div>
<div class="ad-miss" data-guess="T1110.003">That is the spray from earlier in this case. Riley wants the attack on svc-reports.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1558.003}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Kerberoasting, T1558.003. With the account disabled and its SPN gone, the domain controller has no ticket to hand out for it, so there is nothing to crack. You disabled rather than deleted, so the account and its history are still there for the investigation, and IT can reverse it in seconds if something turns out to depend on it.</p>
</div>
<div>
<span>What to do</span>
<p>Update the Description to say why it was disabled and when. For service accounts that are still needed, the fix is AES only and a long password, or a managed service account. Next week: what an attacker who did get in does to stay in.</p>
</div>
</div>
</div>
</div>
