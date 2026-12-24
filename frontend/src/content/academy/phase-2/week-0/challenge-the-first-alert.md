<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The First Alert</h3>
<p class="ad-brief__ask">Can you work one alert from the first question to a ticket nobody has to ask you about?</p>
<p>At 6:10 AM Defender flagged a file written overnight to the Finance share, and the SOC Assistant has already summarized it. Riley Grant, the Tier 2 lead, wants it worked properly before Accounts Payable starts the day. You'll work in your own lab, with PowerShell.</p>
<ul>
<li>What the file is, when it was written and which account wrote it</li>
<li>Whether the AI summary's facts hold up against the evidence</li>
<li>Whether to close it or escalate it, and how long it went unnoticed</li>
</ul>
<p>A ticket Riley can file without asking you a single follow-up question.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="soc-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · What · Medium · PowerShell · INC-1096</span>
<h4>Find the File</h4>
<p><strong>Defender · Unusual file activity on the Finance share · 6:10 AM</strong><br>"A file was written to the Finance share outside business hours. Its name suggests a change to payment details."</p>
<p><strong>Task:</strong> List the Finance share at <code>C:\PurveX\Shares\Finance</code> and find the file the alert is about.<br>Report its full name, including the extension.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Find the File" placeholder="a file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{LedgerLine_Remittance_Update.txt}" data-accept="LedgerLine_Remittance_Update">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Several files sit on the Finance share. Only one is about changing where a payment goes.</p>
<ul>
<li>Run the Get-ChildItem command from Tools You'll Use against the Finance share.</li>
<li>Read the names. Remittance means the details a payment is sent to.</li>
<li>Report the name exactly as it appears, with its extension.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="Invoice_0923.pdf.exe|Invoice_0923.pdf">That one is from a Phase 1 ticket, a program dressed up as a PDF. This alert is about payment details.</div>
<div class="ad-miss" data-guess="Vendor-Contacts.csv|Vendor-Contacts">That is the firm's ordinary vendor contact list. Look for the file about changing where a payment goes.</div>
<div class="ad-miss" data-guess="vendor-payments-SAMPLE.csv|vendor-payments-SAMPLE|Wire_Approvals_Nov.csv|Wire_Approvals_Nov|settlement-batch-0930.csv|Q3-Budget-Summary.csv">That is one of the firm's ordinary finance records. Look for the file that asks for a change to where a payment goes.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{LedgerLine_Remittance_Update.txt}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The alert's name, "unusual file activity", is what the rule saw. The file is what happened. Every other question in this case hangs off this one fact, so it comes first, written exactly as it appears on disk.</p>
</div>
<div>
<span>What to do</span>
<p>Put the full path in the ticket: <code>C:\PurveX\Shares\Finance\LedgerLine_Remittance_Update.txt</code>. That answers where as well as what.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="soc-02" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · When · Medium · PowerShell · INC-1096</span>
<h4>When Was It Written?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 7:05 AM</strong><br>"Outside business hours" could mean seven in the evening or three in the morning. Give me the exact time.</p>
<p><strong>Task:</strong> Read the file's LastWriteTime.<br>Report the time in 24-hour form, such as 14:05.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for When Was It Written?" placeholder="a time like 14:05" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{23:52}" data-accept="2352|23:52:00|11:52pm|11:52 pm|11:52:00 pm">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Get-ChildItem command in Tools You'll Use shows LastWriteTime. Read the time on the 3 November entry, and convert it to the 24-hour clock if it shows AM or PM.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="11:52|11:52am|1152">Check AM or PM. 11:52 in the morning and 11:52 at night are two different stories. Riley asked for the 24-hour time.</div>
<div class="ad-miss" data-guess="06:10|6:10|0610">That is when the alert fired, the next morning. Riley wants when the file was written.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{23:52}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>23:52 on a Tuesday is nearly seven hours after a normal working day ends. The 24-hour clock matters here. AM and PM are easy to misread at 7 AM, and a twelve-hour error turns an after-hours write into an ordinary one.</p>
</div>
<div>
<span>What to do</span>
<p>Record the date and time with its source: <code>LastWriteTime 2026-11-03 23:52, server time</code>.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="soc-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Who · High · PowerShell · INC-1096</span>
<h4>Whose File Is It?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 7:15 AM</strong><br>"Before anyone calls Finance, I need the account. Which account owns that file?"</p>
<p><strong>Task:</strong> Read the file's owner with Get-Acl.<br>Report the account name, without the domain.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Whose File Is It?" placeholder="an account name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{nadia.farouk}" data-accept="purvex\nadia.farouk|purvexfinancial\nadia.farouk">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Get-Acl command in Tools You'll Use. The Owner comes back as DOMAIN\account. Report the part after the backslash.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="it.support">That account does not exist in this directory. Read the owner on the file itself.</div>
<div class="ad-miss" data-guess="administrators|builtin\administrators|administrator">That is the default owner of files an administrator creates. Check you read the LedgerLine file, not the folder.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{nadia.farouk}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The owner is normally the account that created the file, so the file was written with nadia.farouk's credentials. That is not the same as Nadia writing it. Someone with Nadia's password would leave exactly the same evidence. The ticket says "by nadia.farouk's account" until somebody confirms otherwise.</p>
</div>
<div>
<span>What to do</span>
<p>Look the account up next. Its Description says who Nadia is, and what Nadia's working day looks like.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="soc-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · What · High · PowerShell · INC-1096</span>
<h4>What Does It Ask For?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 7:25 AM</strong><br>"Don't open it in Word. Read it as text and tell me whose payments it's trying to move."</p>
<p><strong>Task:</strong> Read the file with Get-Content.<br>Report the vendor whose bank details it asks to change.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What Does It Ask For?" placeholder="a vendor name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{LedgerLine}" data-accept="Ledger Line">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Get-Content command in Tools You'll Use with the file's full path. The vendor is named in the line about remittance details.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="Corvane Bank|Corvane">That is the new bank the payments would go to. Riley asked for the vendor whose payments would move.</div>
<div class="ad-miss" data-guess="PurveX|PurveX Financial">PurveX is the payer. The file names the vendor being paid.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{LedgerLine}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The request is to redirect LedgerLine's payments to a new account before Friday's payment run, with the Approved by line left empty. A fake bank-detail change is a classic form of business email compromise, a fraud the FBI says caused more than $55 billion in reported losses over a decade. One approved change quietly sends every later payment to the attacker.</p>
</div>
<div>
<span>What to do</span>
<p>Note the vendor, the new bank details and the empty approver line. LedgerLine's real number is in <code>Vendor-Contacts.csv</code> on the same share. That is the number to call, never one that comes with the request.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="soc-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 05 · Apply it · Checking AI · High · SOC Assistant · INC-1096</span>
<h4>Check the Summary</h4>
<p><strong>SOC Assistant · AI alert summary · 6:11 AM</strong><br>"At 11:52 AM on 3 November, it.support saved a document to the Finance share. The document asks Accounts Payable to update LedgerLine's bank details. Activity during business hours by IT staff. Suggest closing as benign."</p>
<p><strong>Task:</strong> Compare the summary's four facts with your evidence, across the time, the account, the location and the request.<br>Report how many of the four your evidence contradicts.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Check the Summary" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{2}" data-accept="two">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Check each fact against what you found in tickets 01 to 04. A fact is contradicted if your evidence says something different, not if it is merely incomplete.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="1|one">Look again at both the time and the account. Each one is a separate fact.</div>
<div class="ad-miss" data-guess="3|three|4|four">The file really is on the Finance share, and it really does ask about LedgerLine's bank details. Count only the facts your evidence contradicts.</div>
<div class="ad-miss" data-guess="0|zero|none">Compare the summary's time and account with what Get-ChildItem and Get-Acl told you.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{2}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Two wrong facts out of four, and they are the two that matter. The assistant read 23:52 as 11:52 AM and named an account that does not exist, and its verdict, routine IT work in business hours, was built on both mistakes. The location and the request were right, which is exactly why a summary like this is convincing.</p>
</div>
<div>
<span>What to do</span>
<p>Record the correction in the ticket. The summary gave 11:52 AM and it.support, and the evidence says 23:52 and nadia.farouk. It tells the team how far to trust the tool on the next alert.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="soc-06" data-attempts="0">
<span class="ad-mission__num">Ticket 06 · Apply it · Triage Decision · High · Incident Response · INC-1096</span>
<h4>Close or Escalate?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 7:40 AM</strong><br>"Read nadia.farouk's Description, then tell me how this goes in the queue."<br><strong>A</strong> Close it as benign. nadia.farouk is a real Accounts Payable account, so a payment file from it is normal work.<br><strong>B</strong> Escalate it as a suspected payment fraud. It is a bank-detail change written well outside Nadia's hours, with no approver and no record of a call-back, so Accounts Payable should hold it until the vendor is called on the number already on file.<br><strong>C</strong> Disable nadia.farouk and delete the file straight away, then close the ticket.</p>
<p><strong>Task:</strong> Read nadia.farouk's Description with Get-ADUser, then select the right call and enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Close or Escalate?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Description gives Nadia's working hours and what a vendor bank change needs. Compare both with what the file shows.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">A real account is exactly what someone with stolen credentials would use. The time, the missing approver and the lack of any recorded call-back are what make it suspicious.</div>
<div class="ad-miss" data-guess="c">Deleting the file destroys the evidence, and disabling a person's account is a containment decision for Tier 2, made with more than one file to go on.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This is a true positive until proven otherwise. The rule fired on something real, and nothing about it matches how PurveX approves a bank change. Escalation is decided by impact and urgency, not certainty. Money is at risk and the payment run is days away, so it goes to Tier 2 now, with what is proven and what is not stated plainly.</p>
</div>
<div>
<span>What to do</span>
<p>Escalate to Riley with the five Ws, ask Accounts Payable to hold any LedgerLine change, and note that Nadia has not yet been reached.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="soc-07" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 07 · Apply it · Metrics · Low · Reference · INC-1096</span>
<h4>How Long Did It Sit There?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:00 AM</strong><br>"The SOC manager tracks time to detect on every case. Ours counts from the moment it happened to the moment the alert fired."</p>
<p><strong>Task:</strong> Use the file's write time and the alert's time, 6:10 AM the next morning.<br>Report the time to detect in minutes.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for How Long Did It Sit There?" placeholder="a number of minutes" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{378}" data-accept="378 minutes|378 mins|378 min|378m">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Count the minutes from 23:52 to midnight, then add the minutes from midnight to 06:10.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="6|6.3|6.18|618">That is the length in hours and minutes. Riley asked for minutes only.</div>
<div class="ad-miss" data-guess="382|442|1062">Check the sum across midnight. From 23:52 to 00:00 is 8 minutes.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{378}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>378 minutes, a little over six hours. For six hours, a change request sat on a share where anyone in Accounts Payable could have acted on it. Numbers like this are how a SOC argues for better detection, and they only come out right when the clock's start and stop are agreed and written down.</p>
</div>
<div>
<span>What to do</span>
<p>Put the number in the ticket with both times, written 23:52 and alert 06:10, a gap of 378 minutes.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="soc-08" data-attempts="0">
<span class="ad-mission__num">Ticket 08 · Stretch · Ticket Writing · Report to Tier 2 · INC-1096</span>
<h4>The Note Riley Files</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:15 AM</strong><br>"Get that file out of reach of Accounts Payable, but keep it, I'll want it later. Then give me the note. Which one can I act on without calling you?"<br><strong>A</strong> Suspected payment fraud. LedgerLine_Remittance_Update.txt on the Finance share asks Accounts Payable to move LedgerLine's payments to a new bank. Written 11:52 AM on 3 Nov by it.support, during business hours. Approver line empty. Recommend closing as benign IT activity.<br><strong>B</strong> Suspected payment fraud, not yet confirmed. LedgerLine_Remittance_Update.txt on the Finance share asks Accounts Payable to move LedgerLine's payments to a new bank. Written 23:52 on 3 Nov, outside nadia.farouk's 08:00 to 17:00 hours (Description). Owner nadia.farouk (Get-Acl). Nadia not yet reached. No approver. Moved to Quarantine and Accounts Payable asked to hold. AI summary was wrong on time and account. Next: call LedgerLine on the number on file.<br><strong>C</strong> Nadia Farouk wrote a fake bank change late at night to steal LedgerLine's payments. File deleted. Recommend disabling the account and informing HR.</p>
<p><strong>Task:</strong> Move <code>LedgerLine_Remittance_Update.txt</code> to <code>C:\PurveX\Quarantine</code>, without deleting it. Then select the note Riley can file and enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Note Riley Files" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Move-Item command in Tools You'll Use. For the note, check every fact in each option against tickets 01 to 07, and look for the one that keeps what is proven apart from what is not.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">That note repeats the AI summary's two mistakes, the time and the account, and its recommendation is built on them.</div>
<div class="ad-miss" data-guess="c">That note states a guess as a fact. The evidence shows Nadia's account, not Nadia. It also says the file was deleted, which would destroy the evidence.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Note B can be acted on by someone who has never seen the alert. Every fact has its source, the unconfirmed part is labeled as unconfirmed, the AI's mistakes are corrected on the record, and the next step is clear. It is also the only one that does not accuse a person of a crime on the strength of a file owner.</p>
</div>
<div>
<span>What to do</span>
<p>File it, and keep the case open until LedgerLine confirms by phone whether it asked for any change. That one call decides whether this was fraud, and whose account to look at next.</p>
</div>
</div>
</div>
</div>
