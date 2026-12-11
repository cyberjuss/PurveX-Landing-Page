<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Tuesday After the Breach</h3>
<p class="ad-brief__ask">Can you tell whether each thing is encoded, encrypted or hashed, and act on it?</p>
<p>A training vendor that PurveX staff use announced a breach last night, and the IT desk is full.</p>
<ul>
<li>Whether a script's password is really encrypted</li>
<li>Which download does not match its checksum</li>
<li>Which password two staff accounts share</li>
</ul>
<p>Every exposed secret contained, and the script fixed for good.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 10 solved</span>
</div>

<div class="ad-mission" data-id="w2-03" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 01 · Warm-up · Encryption · Medium · INC-1091</span>
<h4>The Recovery Key Call</h4>
<p><strong>Phone call · 8:30 AM</strong><br>"Hi this is Sam Whitfield from Wealth Management.<br>My laptop rebooted for an update and now a blue BitLocker screen is asking for a 48-digit key.<br>I'm calling from my personal phone and I have a client in ten minutes.<br><br>Can you read me the key?"<br><strong>A</strong> Read the key out now since the client meeting cannot wait<br><strong>B</strong> Tell Sam the data cannot be recovered and the laptop must be wiped<br><strong>C</strong> Confirm this is really Sam first by calling back on the number in the directory or checking with Sam's manager then give the key</p>
<p><strong>Task:</strong> Select what you would do and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Recovery Key Call" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The recovery key is the one thing that unlocks the whole encrypted drive. Ask yourself who would gain from getting it read out over the phone, especially the morning after a breach.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Anyone can say they're Sam, and urgency is a classic pressure tactic. The key unlocks everything on the drive, so check who you're talking to first.</div>
<div class="ad-miss" data-guess="b">Nothing is lost. BitLocker is doing its job, and the recovery key unlocks the drive with all of Sam's data intact.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{c}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Verify Sam through a channel you already trust before reading the key, since an unknown number and a deadline is exactly how attackers talk their way past disk encryption, and log the request so the key gets rotated once the laptop is back in IT's hands.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w2-01" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · Encoding · High · INC-1091</span>
<h4>Decode the Settlement Script</h4>
<p><strong>Taylor Osei · Operations · 8:40 AM</strong><br>"The clearing vendor's support team wants a copy of our settlement upload script to debug a failed transfer.<br>The comment at the top says the password is encrypted so I assume it's fine to send it straight from the IT share."</p>
<p><strong>Task:</strong> Answer Taylor.<br>Confirm whether the password is really encrypted and report what it is.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Decode the Settlement Script" placeholder="the password" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{Settle-Now-2026!}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Analysts decode values like this in CyberChef, the free tool from GCHQ that runs in the browser. A value made only of the digits 0 to 9 and the letters a to f is usually hex. Undo one layer at a time until you can read it.</p>
<ul>
<li>On your lab's domain controller, open <code>C:\PurveX\Shares\IT\settlement-upload.ps1</code> and copy the value of <code>$Password</code>.</li>
<li>Open CyberChef at <code>gchq.github.io/CyberChef</code> and paste the value into Input.</li>
<li>Drag in From Hex. If the output still isn't readable and ends in <code>=</code>, add From Base64 below it.</li>
</ul>
<p>In PowerShell, the same two steps:</p>
<ul>
<li><code>$hex = "553256306447786c4c553576647930794d44493249513d3d"; $b64 = -join ($hex -split '(..)' | Where-Object { $_ } | ForEach-Object { [char][Convert]::ToInt32($_, 16) }); [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b64))</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="553256306447786c4c553576647930794d44493249513d3d|purvex-settle">That's straight from the script. Decode the $Password value and report what it says.</div>
<div class="ad-miss" data-guess="U2V0dGxlLU5vdy0yMDI2IQ==">That's one layer down, and it's Base64. Add From Base64 after From Hex.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Settle-Now-2026!}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The comment called it AES encryption, but it was hex wrapped around Base64, two encodings anyone can reverse in seconds with no key. Sending the script to the vendor would have handed the settlement account's real password to a company that was breached last night.</p>
</div>
<div>
<span>What to do</span>
<p>Advise Taylor not to send it, and send the vendor a copy with the password line removed. Because the password has sat readable in a shared folder, treat it as exposed and have it changed. Ticket 05 returns to the proper fix.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w2-02" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Hashing · High · INC-1058 · INC-1091</span>
<h4>Catch the Altered Download</h4>
<p><strong>Riley Kwan · Operations · 9:05 AM</strong><br>"The breach notice says to update the VPN client today so I downloaded version 2.4.1 from the IT share.<br>There are three mirrors of it and IT posted a checksum next to each one.<br><br>Which one is safe to install?"</p>
<p><strong>Task:</strong> Answer Riley.<br>Find the mirror that is not safe to install and quarantine it.<br>Report its file name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Catch the Altered Download" placeholder="a file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{vpn-client-2.4.1-mirror-b.txt}" data-accept="vpn-client-2.4.1-mirror-b|mirror-b.txt|mirror-b">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A file's SHA-256 changes completely if even one character changes, so the genuine copies all produce exactly the published value, and an altered copy produces something else.</p>
<ul>
<li>On your lab's domain controller, read the published value in <code>C:\PurveX\Shares\IT\checksums.txt</code>.</li>
<li>In PowerShell, run <code>Get-FileHash C:\PurveX\Shares\IT\vpn-client-2.4.1-mirror-a.txt</code>, then the same command on mirror-b and mirror-c. Compare each Hash value to the one in checksums.txt.</li>
<li>Move the one that doesn't match into <code>C:\PurveX\Quarantine</code>, since moving it keeps it as evidence.</li>
</ul>
<p>In PowerShell, checking all three mirrors in one command:</p>
<ul>
<li><code>Get-FileHash C:\PurveX\Shares\IT\vpn-client-2.4.1-mirror-*.txt | Select-Object Path, Hash</code></li>
<li><code>Move-Item C:\PurveX\Shares\IT\vpn-client-2.4.1-mirror-b.txt C:\PurveX\Quarantine\</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="vpn-client-2.4.1-mirror-a.txt|vpn-client-2.4.1-mirror-c.txt|mirror-a|mirror-c|a|c">That mirror's hash matches the published checksum, so it's the genuine file. Compare the other two.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{vpn-client-2.4.1-mirror-b.txt}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>All three files looked the same at a glance. Only the hash showed that mirror B differs, and opening it shows why: it identifies itself as an unsigned build. On a day when attackers know staff are rushing to update, a tampered installer is exactly what they would plant.</p>
</div>
<div>
<span>What to do</span>
<p>Keep the altered copy in quarantine as evidence, point Riley to a mirror that matches, and notify IT so the compromised mirror can be traced and taken down.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w2-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Stretch · Storing Passwords · Critical · INC-1058 · INC-1091</span>
<h4>Crack the Shared Hash</h4>
<p><strong>Alex Rivera · IT · 10:15 AM</strong><br>"The breached vendor stored passwords as plain SHA-256 with no salt.<br>I put the PurveX accounts from its user table into <code>exported-hashes.txt</code> in the IT share and two of our staff have the exact same hash.</p>
<p>Same hash with no salt means the same password.<br>Can you find who it is and what the password is before anyone else reuses it?"</p>
<p><strong>Task:</strong> Answer Alex.<br>Find the password those two accounts share and make sure neither account can keep using it.<br>Report the password.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Crack the Shared Hash" placeholder="the password" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{Winter2026}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>With no salt, the same password always produces the same hash. That means you can hash every word in the list and look for a match, which is what an attacker holding this table would do.</p>
<ul>
<li>On your lab's domain controller, open <code>C:\PurveX\Shares\IT\exported-hashes.txt</code> and find the two accounts with the same hash.</li>
<li>Open CyberChef, and paste the whole contents of <code>common-passwords.txt</code> into Input, one word per line.</li>
<li>Add Fork, then SHA2 set to 256 below it. Fork hashes every line on its own instead of the whole block as one value.</li>
<li>Read down the Output for the line whose hash matches the one from the table. That word is the password.</li>
<li>For both accounts, open the account in Active Directory Users and Computers, and on the Account tab tick User must change password at next logon.</li>
</ul>
<p>In PowerShell, the same hashing and matching in one command:</p>
<ul>
<li><code>$t = Import-Csv C:\PurveX\Shares\IT\exported-hashes.txt; $sha = [Security.Cryptography.SHA256]::Create(); Get-Content C:\PurveX\Shares\IT\common-passwords.txt | ForEach-Object { $w = $_; $h = -join ($sha.ComputeHash([Text.Encoding]::ASCII.GetBytes($w)) | ForEach-Object { $_.ToString("x2") }); $t | Where-Object sha256 -eq $h | ForEach-Object { "$($_.account) uses $w" } }</code></li>
<li><code>"taylor.osei", "jordan.ellis" | ForEach-Object { Set-ADUser $_ -ChangePasswordAtLogon $true }</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="taylor.osei|jordan.ellis">That's one of the two accounts. Report the password they share.</div>
<div class="ad-miss" data-guess="5d2c4f6de7f85dcc139b10980150a5b4e1b2e22328bdac7817aa72c45e41b3b3">That's the shared hash. Hash the words in the list until one matches it, and report that word.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Winter2026}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Because the vendor used no salt, the table gave away who shares a password before anything was cracked, and a list of twenty common passwords was enough to find it. If either person reuses Winter2026 at PurveX, the attacker already has a working company password.</p>
</div>
<div>
<span>What to do</span>
<p>Force a change at next logon for everyone in the exported list, starting with these two, and advise them not to reuse passwords between work and outside services. A salted, slow hash (as described in the lesson) is what stops one breach from becoming this.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="w2-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 05 · Stretch · Wrap-up · Report to the IT Lead · INC-1091</span>
<h4>Fix the Script for Good</h4>
<p><strong>Alex Rivera · IT · 11:00 AM</strong><br>"Following up on the settlement script from this morning.<br>Operations still needs it to run every night.<br><br>What is the correct remediation?"<br><strong>A</strong> Remove the password from the script and store it in a secrets vault or run the job under a managed service account then rotate the exposed password<br><strong>B</strong> Encrypt the password with AES and keep the key in the same script so it can decrypt at run time<br><strong>C</strong> Replace the password with its SHA-256 hash so no one can read it</p>
<p><strong>Task:</strong> Select the correct remediation and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Fix the Script for Good" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think about what each of the three methods can and can't do. The script has to send the real password to the vendor every night.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">Encryption only protects data from people who don't have the key. With the key sitting in the same script, anyone who can read the script can decrypt the password.</div>
<div class="ad-miss" data-guess="c">A hash can't be turned back into the password, so the script couldn't sign in to the vendor any more. Hashing is for checking a password, not for sending one.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A vault or a managed service account is the only one of these three that actually keeps the password out of the script, so move it there and rotate the exposed password with the vendor.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w2-06" data-attempts="0">
<span class="ad-mission__num">Ticket 06 · Apply it · Encoding · Medium · INC-1091</span>
<h4>Is This Really Encrypted?</h4>
<p><strong>Alex Rivera · IT · 11:20 AM</strong><br>"Found a second script next to the settlement one, this time for backup notifications.<br>Same comment, says the webhook secret is encrypted.<br><br>After this morning I don't believe that comment anymore. Can you check?"</p>
<p><strong>Task:</strong> Answer Alex.<br>Decode the secret in <code>backup-notify.ps1</code> and report what it actually is.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Is This Really Encrypted?" placeholder="the secret" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{Vendor-Backup-99}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This one only has one layer, not two like this morning's script. A value made of letters, digits, <code>+</code>, <code>/</code> and padded with <code>=</code> at the end is usually Base64 on its own.</p>
<ul>
<li>On your lab's domain controller, open <code>C:\PurveX\Shares\IT\backup-notify.ps1</code> and copy the value of <code>$WebhookSecret</code>.</li>
<li>Open CyberChef at <code>gchq.github.io/CyberChef</code>, paste the value into Input, and drag in From Base64.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("VmVuZG9yLUJhY2t1cC05OQ=="))</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="vmvuzg9ylujhy2t1cC05oq==">That's straight from the script, still encoded. Decode it and report what it says.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Vendor-Backup-99}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>One layer of Base64 is even easier to reverse than this morning's hex-wrapped version, and it carries the same comment claiming it's encrypted. A comment is a claim, not a control, and the only way to know what actually protects a value is to try reversing it yourself.</p>
</div>
<div>
<span>What to do</span>
<p>Treat this secret as exposed the same way as this morning's, and check whether any other script on the share makes the same claim before trusting it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w2-07" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · Account Lifecycle · High · INC-1084</span>
<h4>Cut the Vendor Loose</h4>
<p><strong>Priya Nair · IT · 12:00 PM</strong><br>"The training platform that got breached still has a live integration account on our side.<br>We decided this morning to drop that integration rather than wait for them to confirm it's safe.<br><br>Can you shut its access down?"</p>
<p><strong>Task:</strong> Find <code>svc-trainingvendor</code> in the Service Accounts folder and disable it.<br>Report the word its Description uses for what it connects.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Cut the Vendor Loose" placeholder="a word" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{integration}" data-accept="integration account">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This account doesn't belong to a person, so look in the Service Accounts folder rather than a department's Users folder.</p>
<ul>
<li>Use Find to open <code>svc-trainingvendor</code> and read the Description.</li>
<li>Right-click the account and choose Disable Account.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser svc-trainingvendor -Properties Description | Select-Object Description</code></li>
<li><code>Disable-ADAccount svc-trainingvendor</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="platform|training">That's part of what it connects to, not the word the Description uses for the account's job. Read the Description again.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{integration}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A breached vendor's own systems are outside PurveX's control, but this account's sign-in to PurveX isn't. Leaving it enabled trusts that the vendor's breach didn't reach whatever lets it authenticate, which this morning's notice gives no reason to assume.</p>
</div>
<div>
<span>What to do</span>
<p>Disable the account now and let Operations decide whether to re-enable it once the vendor confirms what was actually exposed, rather than the other way around.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w2-08" data-attempts="0">
<span class="ad-mission__num">Ticket 08 · Apply it · Password Policy · Medium · INC-1085</span>
<h4>A Second Name in the Table</h4>
<p><strong>Alex Rivera · IT · 1:10 PM</strong><br>"Went back through the exported hash table once more now that we have the full staff list.<br>Harper Voss is in it too, a different password than the pair from this morning, and set to never expire.<br><br>Can you close that part out?"</p>
<p><strong>Task:</strong> Open <code>harper.voss</code> and remove the password-never-expires exemption.<br>Report the department the account belongs to.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for A Second Name in the Table" placeholder="a department" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{operations}" data-accept="ou=operations">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This is the same exemption from this morning's ticket, on a different account. Clearing it doesn't need the password itself, only the setting.</p>
<ul>
<li>Use Find to open <code>harper.voss</code> and go to the Account tab.</li>
<li>Under Account options, clear Password never expires.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ADUser harper.voss -Properties Department | Select-Object Department</code></li>
<li><code>Set-ADUser harper.voss -PasswordNeverExpires $false</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="it|finance">That's not the department on this account. Read Harper's own Department field.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Operations}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A breach that exposes a password once is bad enough. A password that never has to change turns that one exposure into a standing one, for as long as the account exists.</p>
</div>
<div>
<span>What to do</span>
<p>Clear the exemption and force a change at next logon, the same as the first two accounts, and check the rest of the exported table for the same setting before closing the day out.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w2-09" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 09 · Warm-up · Social Engineering · INC-1091</span>
<h4>Verify the Verification Email</h4>
<p><strong>Email · 2:00 PM</strong><br>An email arrives, addressed from the breached training vendor's own domain.<br>"Your account may be affected. Click here to verify your account is secure."<br>It's the same morning as the breach notice, and the link goes to a sign-in page.<br><strong>A</strong> Click it right away, since it's probably a legitimate follow-up to this morning's breach notice<br><strong>B</strong> Forward it to everyone as a warning before checking anything about it<br><strong>C</strong> Don't click it. Check the vendor's own published security page or contact, independently of this email, before trusting anything it says</p>
<p><strong>Task:</strong> Select what to do with the email and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Verify the Verification Email" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{c}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A real breach notice is exactly what a phishing email pretending to be a breach notice would copy. The day of a real breach is when a fake one does its best work.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">The timing is exactly why it's worth suspecting, not trusting. A breach notice is the easiest thing to fake the same day a real one goes out.</div>
<div class="ad-miss" data-guess="b">Forwarding an unverified link spreads the risk to everyone who gets it before anyone has confirmed it's safe to click.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{c}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Checking a claim through a channel the email itself didn't provide is the same instinct that caught this morning's recovery-key call. A breach notice that asks you to click a sign-in link is worth exactly as much suspicion as a stranger asking for a password over the phone.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="w2-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 10 · Stretch · Documentation · Report to the IT Lead · INC-1091</span>
<h4>What Goes in the Timeline</h4>
<p><strong>Alex Rivera · IT · 3:00 PM</strong><br>"Closing out today's incident report.<br><br>Which of these belongs in the timeline as evidence, rather than as something we just remember happening?"<br><strong>A</strong> "The team felt like something was off this morning"<br><strong>B</strong> The exact file paths, hashes and account names each ticket actually found and changed<br><strong>C</strong> A guess at how the training vendor's breach happened</p>
<p><strong>Task:</strong> Select what belongs in the timeline and enter its letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What Goes in the Timeline" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Ask which of these three someone outside today's work, reading the report cold, could actually verify.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">A feeling isn't evidence, even when it turned out to be right. It can go in as color, but not as the record.</div>
<div class="ad-miss" data-guess="c">A guess about the vendor's own breach is outside what today's tickets actually established. Report what your own lab showed, not what you suspect about theirs.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Every other ticket today named a specific file, hash, account or password, and that's what makes each one stand up months later if anyone needs to check it. A report built on specifics can be verified; one built on impressions can only be trusted.</p>
</div>
</div>
</div>
</div>
