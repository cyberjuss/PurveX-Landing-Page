<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Attachment That Isn't What It Looks Like</h3>
<p class="ad-brief__ask">Can you catch a weapon before anyone ever opens it?</p>
<p>Priya Shah in Compliance got an invoice she never requested, from a domain that isn't quite right.</p>
<ul>
<li>A disguised attachment, built and read the way a mail gateway would</li>
<li>The header detail that gives the whole thing away</li>
</ul>
<p>A caught Delivery, classified and escalated correctly.<br>You'll need your hosted lab running. The file this week uses is a harmless, standard antivirus test string, not real malware.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 10 solved</span>
</div>

### Build the Disguise Yourself

Open PowerShell as an administrator on the domain controller and create a file using the EICAR standard test string, the same harmless string every major antivirus engine recognizes on sight. Defender deletes it the moment it lands, so first make a sandbox folder and exclude it, the way an analysis sandbox excludes its own samples. Name the file the way a real phishing attachment would be named.

```powershell
New-Item -ItemType Directory -Path "C:\PurveX\Sandbox" -Force | Out-Null
Add-MpPreference -ExclusionPath "C:\PurveX\Sandbox"
Set-Content -Path "C:\PurveX\Sandbox\Invoice_Overdue.pdf.exe" -Value 'X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*' -NoNewline
```

<div class="ad-mission" data-id="kcd-01" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1180 · Medium</span>
<p><strong>Task:</strong> Run <code>Get-Item "C:\PurveX\Sandbox\Invoice_Overdue.pdf.exe" | Select-Object Extension</code> and report the Extension field it returns, the file's real, executable type.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the file's real extension" placeholder=".something" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{.exe}" data-accept="exe">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Windows always treats the last period in a filename as the start of its real extension, whatever comes before it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>.exe</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Windows reads a file's type from the text after the last period, full stop. Everything before that, including the <code>.pdf</code> in the middle of this filename, is just more filename to Windows, however convincing it looks to a person reading it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcd-02" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Task · INC-1180 · Medium</span>
<p><strong>Task:</strong> Windows Explorer hides known file-type extensions by default. With that default setting on, which extension would Priya actually see when she looks at this file, not the real one you just confirmed?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the visible extension under default Explorer settings" placeholder=".something" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{.pdf}" data-accept="pdf">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Explorer drops only the final, real extension from what it displays.</p>
<ul>
<li>Everything before it, including the fake one in the middle, stays visible.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>.pdf</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Explorer drops the real, final extension and leaves everything else in the name untouched, which is exactly the gap T1036.007 exploits. Priya sees <code>Invoice_Overdue.pdf</code> and reasonably assumes it's a document, while the file underneath is a program.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcd-03" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1180 · Medium</span>
<p><strong>Task:</strong> Run <code>Get-FileHash "C:\PurveX\Sandbox\Invoice_Overdue.pdf.exe" -Algorithm SHA256</code> and report the first eight characters of the Hash it returns.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the start of the file's hash" placeholder="eight characters" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{275a021b}" data-accept="275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The Hash column is 64 characters long. If the file is missing, Defender removed it: check the exclusion step above and create it again.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>275a021b</code></p>
</div>
<div>
<span>Why it matters</span>
<p>That's the same hash as the Phishing Chain's <code>Q3_Rebalance_Summary.pdf.exe</code>, because both files hold the same 68 bytes. A file's contents, not its name, produce its hash, so a renamed file hashes the same whatever extension it's wearing. That's why a reputation lookup by hash still works after an attacker renames the file.</p>
</div>
</div>
</div>
</div>

### Read the Header

<div class="ad-mission" data-id="kcd-04" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 02 · Reported Email · INC-1181 · Medium</span>
<p><strong>SOC Queue · User-Reported Phishing · 9:40 AM</strong><br>Priya Shah forwards an email to the SOC instead of opening its attachment. The header reads: From "Accounts Payable" &lt;billing@purvexfinancial-support.com&gt;, Subject: "Invoice Overdue, Action Required," with <code>Invoice_Overdue.pdf.exe</code> attached. The company's real domain is purvexfinancial.local.</p>
<p><strong>Task:</strong> Which single detail in the header is the strongest red flag, on its own, before even looking at the attachment? Enter the corresponding letter.<br><strong>A</strong> The subject line says "Overdue," pushing Priya to pay quickly.<br><strong>B</strong> The display name says "Accounts Payable," a team Priya knows.<br><strong>C</strong> The sender's domain, purvexfinancial-support.com, isn't the company's real domain.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the strongest header red flag" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A display name and a subject line are whatever the sender typed. A domain is something only its real owner controls.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Urgent subject lines are common in real invoices too. They're worth noticing, but they don't prove anything on their own.</div>
<div class="ad-miss" data-guess="b">A display name is just text the sender chose to type. Anyone can set theirs to "Accounts Payable" regardless of who they actually are.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>C. The sender's domain doesn't match the company's real one</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A display name and a subject line are freely chosen by whoever sends the mail. A domain is the one part of the header that an attacker can't simply type their way into looking legitimate; they have to register a separate, similar-looking one instead, which is exactly what purvexfinancial-support.com is.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcd-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 02 · Reported Email · INC-1181 · Medium</span>
<p><strong>Task:</strong> Name the ATT&CK technique this attachment and its disguised extension together represent, naming the delivery technique, not the extension trick alone. Use the <code>T####.###</code> format.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the spearphishing attachment technique ID" placeholder="T####.###" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{t1566.001}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This week's lesson named two separate technique IDs.</p>
<ul>
<li>T1036.007 is the double-extension trick. You've already used that one.</li>
<li>This question wants the broader delivery technique instead.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="t1036.007">That's the double-extension trick itself, which you'll still cite as part of this finding. This question wants the broader delivery technique it serves.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>T1566.001</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Spearphishing Attachment names the delivery method. Masquerading: Double File Extension, T1036.007, names the specific disguise this one happens to use. A full write-up cites both, because they answer different questions: how it arrived, and how it hid what it really was.</p>
</div>
</div>
</div>
</div>

### Classify and Place It

<div class="ad-mission" data-id="kcd-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Classification · INC-1182 · Medium</span>
<p><strong>Task:</strong> Priya never requested an invoice, and the sender's domain isn't the company's real one. Classify this case. Enter the corresponding letter.<br><strong>A</strong> False positive. Invoices from new suppliers arrive by email all the time.<br><strong>B</strong> True positive. An unrequested invoice from a lookalike domain, carrying a disguised executable.<br><strong>C</strong> Cannot classify until the attachment is actually opened and run.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for classifying the phishing attempt" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You don't need the attachment opened to classify a phishing attempt. The delivery attempt itself is the finding.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Routine invoices don't arrive from a lookalike domain carrying an executable disguised as a PDF. All three facts together rule that out.</div>
<div class="ad-miss" data-guess="c">You can and should classify a delivery attempt before anyone opens it. Waiting until it runs would mean waiting until the next stage has already happened.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. True positive</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A phishing attempt is a confirmed finding the moment it's delivered, whether or not anyone ever opens it. Waiting for execution before classifying it would mean treating Delivery and Exploitation as the same stage, which this week has drawn a careful line against.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcd-07" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Classification · INC-1182 · Medium</span>
<p><strong>Task:</strong> Priya reported this email without ever opening the attachment. Which kill chain stage does this case sit at right now?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the current kill chain stage" placeholder="a stage name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{delivery}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Nothing has executed. The attachment only reached an inbox.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Delivery</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The attachment arrived. Nobody opened it. That's the whole difference between this stage and the next one, and it's the difference between a case that's over and a case where you still need to find out what ran.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcd-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 03 · Classification · INC-1182 · Medium</span>
<p><strong>Task:</strong> Now suppose Priya had opened the attachment and it had actually run on her machine. Which kill chain stage would that be?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the stage if the attachment had run" placeholder="a stage name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{exploitation}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This is next week's stage: the weakness, here a person's trust, getting used.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Exploitation</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Getting the attachment delivered and getting it run are two different achievements for an attacker, and only one of them happened here. Next week picks up exactly where this would have gone, if Priya had clicked instead of reporting it.</p>
</div>
</div>
</div>
</div>

### Decide

<div class="ad-mission ad-mission--capstone" data-id="kcd-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 04 · Escalation · INC-1183 · Medium</span>
<p><strong>SOC Lead · Case Close-Out · 9:55 AM</strong><br>The mail gateway's own filtering would ordinarily have caught a file like this before it ever reached an inbox. In this case, it reached Priya anyway, and she reported it unopened, so no execution occurred and no containment action beyond deleting the message is needed.</p>
<p><strong>Task:</strong> Decide this case's priority and severity, in TRACE's form: a letter and a word.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the priority and severity of the reported, unopened phishing attempt" placeholder="P#, severity" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{p3, low}" data-accept="p3,low|p3 low">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Compare this to Week 6's recon finding.</p>
<ul>
<li>Week 6, P2: an unexplained foothold was already mapping the domain.</li>
<li>Here: nothing executed, and a human already stopped it by reporting instead of clicking.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="p1, critical|p1 critical">P1 suits an active breach already doing damage. Nothing executed here, and Priya already stopped it by reporting instead of opening the attachment.</div>
<div class="ad-miss" data-guess="p2, medium|p2 medium">Week 6's P2 finding was an unexplained foothold actively mapping the domain. This one is a reported, unopened attachment with no execution and no live foothold to investigate.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>P3, Low</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An attachment that was delivered but never run, caught by a user doing exactly the right thing, is a real finding worth logging and worth adding to the mail filter's rules. It's not an active incident, because nothing executed and nothing needs containing beyond deleting the message. Severity tracks how much damage is actually in progress, not how alarming the attempt looked.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="kcd-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 04 · Prevention · INC-1183 · Medium</span>
<p><strong>Task:</strong> Beyond deleting this one message, which mail gateway rule would catch the next attempt like this one automatically? Enter the corresponding letter.<br><strong>A</strong> Block all mail from domains the firm has never received mail from before<br><strong>B</strong> Block any attachment larger than 10 MB<br><strong>C</strong> Block or quarantine attachments with a double extension, like .pdf.exe</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the mail gateway rule to add" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You spent this whole case reading past one specific disguise.</p>
<ul>
<li>A filter that catches that disguise generically stops the next one automatically.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>C. Block or quarantine double-extension attachments</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Priya caught this one by noticing on her own, which isn't a control you can rely on for the next hundred employees who get the same email. A filter rule that flags any attachment ending in an executable extension preceded by a document-style one catches the pattern itself, not just this one instance of it.</p>
</div>
</div>
</div>
</div>

### Why It Matters

Nothing in this case needed a password cracked or a system exploited. An attacker only needed a lookalike domain, a disguised extension, and Priya to click once. She didn't, and that's the entire difference between a closed Delivery-stage finding and whatever Exploitation would have looked like next. Catching it here is the cheapest the whole kill chain ever gets.
