<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Rebalance Summary</h3>
<p class="ad-brief__ask">Can you work out how the attachment reached the firm, when, and what would have stopped it?</p>
<p>Sam Whitfield in Wealth Management reported an email with a "Q3 rebalance summary" attached, and the gateway's copy is on the Wealth Management share. You already know what the file is. Riley Grant wants the delivery itself investigated, in your own lab and from the message headers.</p>
<ul>
<li>The file's real name and when it landed</li>
<li>Whether there are other copies</li>
<li>Who really sent the message</li>
</ul>
<p>A delivery finding that tells the mail team exactly what to change.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="dlv-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · Disguised Files · High · PowerShell · INC-1074</span>
<h4>What Explorer Didn't Show</h4>
<p><strong>Sam Whitfield · Wealth Management · 8:50 AM</strong><br>"It showed up as a PDF with the normal red icon. I only didn't open it because I wasn't expecting a summary this week. Was it really a PDF?"</p>
<p><strong>Task:</strong> List the Wealth Management share in PowerShell so every name shows in full.<br>Report the extension Windows would use to open the file.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What Explorer Didn't Show" placeholder="an extension" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{exe}" data-accept=".exe">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Windows always goes by the last extension, the part after the final dot.</p>
<ul>
<li><code>Get-ChildItem C:\PurveX\Shares\WealthManagement | Select-Object Name</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="pdf|.pdf">That is the extension Explorer leaves visible. Windows uses the one after the last dot.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{exe}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The real name ends .pdf.exe, and Explorer's default setting hid the .exe. That one setting is why Sam saw a PDF. The finding goes in the report twice, once as the disguise (Masquerading: Double File Extension) and once as a fix, because showing extensions for staff takes this trick off the table.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dlv-02" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · Timeline · Medium · PowerShell · INC-1074</span>
<h4>When Did It Land?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:05 AM</strong><br>"Every timeline needs an anchor. Get me the date the file was written to the share, so I can pull the gateway logs for the same day."</p>
<p><strong>Task:</strong> Read the file's LastWriteTime.<br>Report the date as YYYY-MM-DD.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for When Did It Land?" placeholder="YYYY-MM-DD" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{2026-10-18}" data-accept="18/10/2026|10/18/2026">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>Get-Item -LiteralPath "full path" | Select-Object Name, LastWriteTime</code></p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="#">Check the date again. Read LastWriteTime on the .pdf.exe file itself, not on the folder.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{2026-10-18}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The file was written on 18 October 2026 at 08:41. That time becomes the anchor for the whole case. The gateway's logs for that morning show who else received the same message, and anything that happens on the network after 08:41 is worth checking against it. Note the exact minute in the ticket too, because timelines are built to the minute.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dlv-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Scoping · High · PowerShell · INC-1074</span>
<h4>Is There Another Copy?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:20 AM</strong><br>"Attackers rarely send one copy. If it's sitting under another name on another share, someone else could still open it."</p>
<p><strong>Task:</strong> Hash every file under <code>C:\PurveX\Shares</code> and match against the attachment's SHA-256.<br>Report how many files match.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Is There Another Copy?" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{1}" data-accept="one">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the Get-ChildItem and Get-FileHash command from Tools You'll Use, with the hash from Week 2's case pasted in. A renamed copy has a different name but the same hash.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="2">Check what matched. Invoice_0923.pdf.exe on the Finance share uses the same trick but has different contents, so its hash is different.</div>
<div class="ad-miss" data-guess="0">The original on the Wealth Management share should match itself. Check the hash you pasted.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{1}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Only the original matches, so on the shares this delivery reached one place. Notice that matching by hash is what makes that claim safe, because searching for the name would have missed a renamed copy and might have caught an unrelated file with a similar name. The same sweep across mailboxes, run by the mail team, completes the scope.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dlv-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · Mark of the Web · High · PowerShell · INC-1074</span>
<h4>Would Windows Have Warned?</h4>
<p><strong>Sam Whitfield · Wealth Management · 9:35 AM</strong><br>"If I had double-clicked it, wouldn't Windows have stopped me with one of those 'this came from the internet' warnings?"<br><strong>A</strong> Yes, it carries a Zone.Identifier marking it as from the internet<br><strong>B</strong> No, it has no Zone.Identifier stream, so Windows would treat it as a local file<br><strong>C</strong> Yes, every .exe on a share gets a warning</p>
<p><strong>Task:</strong> List the file's data streams, then enter the letter that matches what you find.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Would Windows Have Warned?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>Get-Item -LiteralPath "full path" -Stream *</code> lists every stream. Look for one named Zone.Identifier.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Read the stream list again. Only :$DATA is there.</div>
<div class="ad-miss" data-guess="c">The internet warning depends on the Mark of the Web, not on where the file sits. Check whether this file carries one.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The file has only its :$DATA stream. When the gateway saved its copy to the share it wrote a fresh file, and the Mark of the Web did not come with it. So if the share copy had been opened, Windows would have treated it as a local file and shown no internet warning. That is a real gap worth writing up. Files that reach staff through shares skip a safety net they get through the browser.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dlv-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 05 · Apply it · Email Headers · High · Header Analysis · INC-1074</span>
<h4>Who Really Sent It?</h4>
<p><strong>Mail team · Gateway quarantine · 9:50 AM</strong><br>"Headers from the message Sam reported, trimmed to the relevant lines:"<br><code>From: "PurveX Operations" &lt;operations@purvexfinancial.com&gt;</code><br><code>Reply-To: operations.desk@outlook-mail.net</code><br><code>Return-Path: &lt;notices@purvexflnancial.com&gt;</code><br><code>Authentication-Results: spf=pass smtp.mailfrom=purvexflnancial.com; dkim=none; dmarc=fail header.from=purvexfinancial.com</code></p>
<p><strong>Task:</strong> Read the headers for the domain the message was actually sent from.<br>Report that domain.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Who Really Sent It?" placeholder="a domain" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{purvexflnancial.com}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The From line is what the reader sees and the sender typed. The envelope sender, in Return-Path, is the one SPF was checked against. Read it letter by letter.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="purvexfinancial.com">That is the firm's own domain, copied into the From line. Read the Return-Path closely, letter by letter.</div>
<div class="ad-miss" data-guess="outlook-mail.net">That is where replies would go. The message itself was sent from the domain in the Return-Path.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{purvexflnancial.com}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>purvexflnancial.com has an l where the i belongs, a look-alike registered to pass a glance. SPF passed because the attacker owns that domain. The Reply-To sends answers to a third address, so a reader who replied to "PurveX Operations" would have been talking to the attacker. Each of these is an indicator, and the look-alike domain goes on the block list straight away.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dlv-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 06 · Apply it · Email Authentication · High · Header Analysis · INC-1074</span>
<h4>The Check That Caught It</h4>
<p><strong>Mail team · Gateway quarantine · 10:00 AM</strong><br>"SPF passed, so the gateway nearly let it through. Which of the three checks is the one that actually compares against the From address Sam saw?"</p>
<p><strong>Task:</strong> Use the same Authentication-Results line.<br>Report the name of the check that failed because the visible From did not match.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Check That Caught It" placeholder="SPF, DKIM, or DMARC" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{dmarc}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Reading a Phishing Email explains what each check compares. Only one of them looks at the From header.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="spf">SPF checks the Return-Path domain, which the attacker owns, so it passed. It never looks at the From line.</div>
<div class="ad-miss" data-guess="dkim">There was no DKIM signature at all, so it neither passed nor compared anything with the From line.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{dmarc}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>DMARC failed because SPF passed for purvexflnancial.com while the From line said purvexfinancial.com, and those do not match. That is exactly the forgery DMARC exists to catch. The fix for the mail team is to quarantine or reject messages that fail DMARC for the firm's own domain, which would have stopped this one at the gateway.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="dlv-07" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · ATT&amp;CK · Medium · MITRE ATT&amp;CK · INC-1074</span>
<h4>Name the Delivery</h4>
<p><strong>Riley Grant · Tier 2 Lead · 10:10 AM</strong><br>"For the ticket, the disguise has its own ID, but I want the one for how it was delivered."</p>
<p><strong>Task:</strong> Find the ATT&amp;CK sub-technique for this kind of delivery.<br>Report its ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Name the Delivery" placeholder="a technique ID like T1234.001" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1566.001}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>It arrived by email, as a file. The table in How Payloads Arrive lists the routes and their IDs.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1566.002">That is a phishing link. This message carried the file itself.</div>
<div class="ad-miss" data-guess="T1036.007|T1036">That is the disguise, Masquerading. Riley asked for the delivery route.</div>
<div class="ad-miss" data-guess="T1566">That is the parent technique. Report the sub-technique for an attachment.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1566.001}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>T1566.001 is Phishing: Spearphishing Attachment. "Spear" because the message was aimed at a specific team with a lure built for them, using the kind of research you saw in Week 1. The ticket now carries both IDs, the delivery and the disguise, which is how a report says precisely what happened in a way the next analyst can search.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="dlv-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 08 · Stretch · Remediation · Report to the Mail Team · INC-1074</span>
<h4>Stop the Next One</h4>
<p><strong>Riley Grant · Tier 2 Lead · 10:30 AM</strong><br>"The mail team will do one change today. Which one closes the most of what we found?"<br><strong>A</strong> Block executable attachments and DMARC failures for our own domain at the gateway, and show file extensions for staff<br><strong>B</strong> Block the single sender address notices@purvexflnancial.com<br><strong>C</strong> Ask Sam to delete the email and remind staff to be careful</p>
<p><strong>Task:</strong> Select the change, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Stop the Next One" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Go back over the four gaps you found, the file type, the forged From, the hidden extension and the missing warning. Pick the option that closes the most of them.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">A new address on a new look-alike domain costs the attacker a few minutes. That blocks this message and nothing else.</div>
<div class="ad-miss" data-guess="c">Deleting the email destroys evidence, and a reminder changes nothing the attacker relied on.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Blocking executable attachments stops this file type outright, enforcing DMARC stops anyone forging the firm's own From address, and showing extensions takes away the disguise. Together they close the routes this attacker used, not just their current address. A good delivery finding always ends this way, with changes to controls rather than to one message.</p>
</div>
<div>
<span>What to do</span>
<p>Record what you found, the look-alike domain, the hash and the 08:41 anchor, in the ticket. If anything ever ran, the next stage is Exploitation, which is next week.</p>
</div>
</div>
</div>
</div>
