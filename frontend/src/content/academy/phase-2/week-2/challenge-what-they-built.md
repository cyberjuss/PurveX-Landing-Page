<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>What They Built</h3>
<p class="ad-brief__ask">Can you work out what a caught attachment really is, without ever running it?</p>
<p>The mail gateway stopped an attachment on its way to Wealth Management and saved a copy to <code>C:\PurveX\Shares\WealthManagement</code> for analysis. Marcus Lee in Threat Intel wants it examined before anyone touches it. The work is in your own lab with PowerShell, plus two public lookups.</p>
<ul>
<li>What the file really is, whatever its name says</li>
<li>A fingerprint the firm can block on</li>
<li>The flaw the same group has used before, and how urgent it is</li>
</ul>
<p>Indicators Marcus can hand to the mail and endpoint teams today.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="wpn-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · File Signatures · High · PowerShell · INC-1074</span>
<h4>Read the First Bytes</h4>
<p><strong>Marcus Lee · Threat Intel · 9:00 AM</strong><br>"The gateway says it's a quarterly rebalance summary, and the icon will say whatever the name says. I don't trust either. What does the file actually start with?"</p>
<p><strong>Task:</strong> Find the rebalance summary in the Wealth Management share and read its first bytes with Format-Hex.<br>Report the first four bytes in hex.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Read the First Bytes" placeholder="four hex bytes" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{58354F21}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>List the folder with full names first, because Explorer may hide part of the name.</p>
<ul>
<li><code>Get-ChildItem C:\PurveX\Shares\WealthManagement | Select-Object Name</code></li>
<li>Run <code>Format-Hex -LiteralPath</code> on the rebalance summary's full path, then <code>| Select-Object -First 1</code>.</li>
<li>Read the first four values after the offset.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="25504446">That is what a real PDF starts with. Read the bytes this file actually has.</div>
<div class="ad-miss" data-guess="4D5A|4D5A9000">That is the signature of a Windows program. Read the bytes this file actually has.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{58354F21}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The file starts with 58 35 4F 21, which is neither %PDF nor MZ. So the name lies twice. It is not a PDF, and despite ending in .exe it is not a working Windows program either. All of that comes out without opening it, which is the whole point of reading signatures first.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="wpn-02" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · File Signatures · High · PowerShell · INC-1074</span>
<h4>So What Is It?</h4>
<p><strong>Marcus Lee · Threat Intel · 9:10 AM</strong><br>"If it isn't a PDF and it isn't a program, the mail team will ask what it is. Look at the text column in the same output and tell me which of these fits."<br><strong>A</strong> Plain readable text with a .pdf.exe name on it<br><strong>B</strong> A working Windows program<br><strong>C</strong> A genuine PDF with an extra extension</p>
<p><strong>Task:</strong> Read the text column of the Format-Hex output, then enter the letter that fits.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for So What Is It?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Run Format-Hex again without <code>Select-Object -First 1</code> to see the whole file. Every byte falls in the range of ordinary keyboard characters.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">A Windows program starts with MZ. This one does not, so Windows could not run it as a program.</div>
<div class="ad-miss" data-guess="c">A genuine PDF starts with %PDF. This one does not.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The whole file is one line of readable characters. That does not make it safe by itself, because scripts are text too, but it tells you the .exe ending and the PDF name are both disguises. The next step is to find out whether anyone else has seen this exact file.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="wpn-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Hashing · High · PowerShell · INC-1074</span>
<h4>Fingerprint It</h4>
<p><strong>Marcus Lee · Threat Intel · 9:20 AM</strong><br>"The endpoint team can block it on every laptop if I give them a fingerprint. Get me the one they use."</p>
<p><strong>Task:</strong> Hash the file with Get-FileHash.<br>Report its SHA-256 hash.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Fingerprint It" placeholder="a SHA-256 hash" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{275A021BBFB6489E54D471899F7DB9D1663FC695EC2FE2A2C4538AABF651FD0F}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use <code>Get-FileHash -LiteralPath</code> with the full path and <code>-Algorithm SHA256</code>. Copy the Hash value whole, all 64 characters.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="44D88612FEA8A8F36DE82E1278ABB02F">That is an MD5 hash, which is broken for security use. Marcus asked for SHA-256.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{275A021BBFB6489E54D471899F7DB9D1663FC695EC2FE2A2C4538AABF651FD0F}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>That hash is now an indicator. Any file anywhere with the same SHA-256 is this exact file. Sharing it is safe in a way sharing the file never is, and it lets the endpoint and mail teams stop every identical copy without anyone having to look at it again.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="wpn-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · File Metadata · Medium · PowerShell · INC-1074</span>
<h4>Too Small to Be a Summary</h4>
<p><strong>Marcus Lee · Threat Intel · 9:30 AM</strong><br>"A real quarterly summary for a client book would be pages long. The mail team's size filter needs a number. How big is this one?"</p>
<p><strong>Task:</strong> Read the file's size with Get-Item.<br>Report it in bytes.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Too Small to Be a Summary" placeholder="a number of bytes" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{68}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>(Get-Item -LiteralPath "full path").Length</code> gives the size in bytes.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="1|0">Explorer rounds small files up to whole kilobytes. Read the exact Length in PowerShell.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{68}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Sixty-eight bytes is a single line of text. No real PDF summary is that small, so size alone contradicts the name. Small details like this are what let you write a confident finding instead of a guess, and an exact size helps the mail team find copies that slipped through under other names.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="wpn-05" data-attempts="0">
<span class="ad-mission__num">Ticket 05 · Apply it · Reputation · High · VirusTotal · INC-1074</span>
<h4>Has Anyone Seen It?</h4>
<p><strong>Marcus Lee · Threat Intel · 9:40 AM</strong><br>"Search the hash, don't upload the file. Tell me what the engines say it is."<br><strong>A</strong> A known ransomware loader<br><strong>B</strong> The industry's standard antivirus test file<br><strong>C</strong> Nothing, no engine has seen it</p>
<p><strong>Task:</strong> Search the SHA-256 on VirusTotal, then enter the letter that matches the result.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Has Anyone Seen It?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Open <code>virustotal.com</code>, choose Search, and paste the hash. Read the names the engines give it on the Detection tab.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Read the detection names closely. They all point to one well-known file, and it is not ransomware.</div>
<div class="ad-miss" data-guess="c">Almost every engine flags this hash. Check you searched the SHA-256, not the file name.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The engines name it EICAR, a harmless file that the antivirus industry agreed every product should flag, so teams can test their defenses safely. In this training lab it stands in for real malware. On the job, a hash lookup like this is often the fastest answer you will get, because someone else has usually met the file first.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="wpn-06" data-attempts="0">
<span class="ad-mission__num">Ticket 06 · Apply it · CVSS · High · NVD · INC-1074</span>
<h4>The Flaw They Used Last Time</h4>
<p><strong>Marcus Lee · Threat Intel · 10:00 AM</strong><br>"The group that favors lures like this used an Outlook flaw against another firm last quarter, CVE-2023-23397. Every one of our laptops runs Outlook. How serious is it on paper?"</p>
<p><strong>Task:</strong> Look up CVE-2023-23397 on NVD.<br>Report its CVSS 3.x base score.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Flaw They Used Last Time" placeholder="a score like 7.5" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{9.8}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Open <code>nvd.nist.gov/vuln/detail/CVE-2023-23397</code> and read the Base Score under CVSS 3.x Severity and Vector Strings.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="critical">That is the band. Marcus wants the number itself.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{9.8}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>9.8 is Critical. The vector explains why. It can be triggered over the network, needs no account and no click, because Outlook processed a specially crafted message on arrival. CISA also lists it in the KEV catalog, so it has been used in real attacks. A Critical, actively exploited flaw in software the whole firm runs is exactly the case where confirming the patch is everywhere becomes urgent.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="wpn-07" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · ATT&amp;CK · Medium · MITRE ATT&amp;CK</span>
<h4>Built or Bought?</h4>
<p><strong>Marcus Lee · Threat Intel · 10:15 AM</strong><br>"Their exploit for that Outlook flaw was a public one, adapted, not something they wrote from scratch. I need the technique for that on the threat profile."</p>
<p><strong>Task:</strong> Find the ATT&amp;CK Resource Development sub-technique for acquiring an exploit rather than writing one.<br>Report its ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Built or Bought?" placeholder="a technique ID like T1234.001" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1588.005}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Resource Development splits into Develop Capabilities and Obtain Capabilities. Open Obtain Capabilities at <code>attack.mitre.org/techniques/T1588</code> and find the sub-technique for exploits.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1587.004|T1587">That is Develop Capabilities, for writing your own. Marcus says this exploit was public, so it was obtained.</div>
<div class="ad-miss" data-guess="T1588">That is the parent technique. Pick the sub-technique for exploits.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1588.005}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>T1588.005 is Obtain Capabilities: Exploits. A group that adapts public exploits tends to move quickly after a flaw is announced, so the gap between a patch being released and that group using the flaw can be days. That is useful for planning. For this group, patch speed matters more than anything else you can do at the weaponization stage.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="wpn-08" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 08 · Stretch · Response · Report to Threat Intel · INC-1074</span>
<h4>Turn It Into Defense</h4>
<p><strong>Marcus Lee · Threat Intel · 10:30 AM</strong><br>"Summing up, a disguised file, a hash, and a group known for a Critical Outlook flaw. What do we do with it now?"<br><strong>A</strong> Block the hash, confirm the Outlook patch on every laptop, and leave the sample in place for the delivery investigation<br><strong>B</strong> Delete the sample so nobody opens it, then close the ticket<br><strong>C</strong> Run the sample on a spare laptop to see what it does</p>
<p><strong>Task:</strong> Select the right response, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Turn It Into Defense" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Look for the option that acts on every indicator you found and still keeps the evidence for whoever investigates how it arrived.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">Deleting it destroys the evidence the delivery investigation needs, and it does nothing about the next copy or the Outlook flaw.</div>
<div class="ad-miss" data-guess="c">Running an unknown sample outside a proper sandbox is how a lookup becomes an incident, and you already know what it is.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This is the most a defender can do at the weaponization stage, turning what the attacker built into blocks and patches before the next copy arrives. Keeping the sample matters too, because next week's question is how it reached the firm, who it reached, and when, and the file itself is part of that evidence.</p>
</div>
</div>
</div>
</div>
