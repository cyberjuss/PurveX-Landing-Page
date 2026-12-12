<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Client Data Review</h3>
<p class="ad-brief__ask">Can you find the client data on the file shares and make sure only the right people can read it?</p>
<p>Compliance asked the desk to review the department shares before the auditor arrives.</p>
<ul>
<li>Where the Social Security numbers live and how many clients they cover</li>
<li>Which reviews and payments and batches are still open</li>
<li>Who can read the client register today</li>
</ul>
<p>A hashed register that only four people can read.<br>Every record is made up, so nothing real is exposed.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 7 solved</span>
</div>

<div class="ad-mission" data-id="cd-01" data-attempts="0">
<span class="ad-mission__num">Task 01 · Warm-up · Data inventory · Low</span>
<h4>Where the Numbers Live</h4>
<p><strong>Situation:</strong> The auditor's first question is always where the firm keeps Social Security numbers.<br>Nobody on the team is sure which file holds them.</p>
<p><strong>Task:</strong> Look through the department folders under <code>C:\PurveX\Shares</code> and find the file with a column of Social Security numbers.<br>Type its file name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Where the Numbers Live" placeholder="file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{client-register-sample.csv}" data-accept="client-register-sample|client-register">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Each department keeps its own folder, so start there. Open the files and read each header row, because the one you want has a column named after the number.</p>
<ul>
<li>On the domain controller, open File Explorer at <code>C:\PurveX\Shares</code>.</li>
<li>Open each department folder and look at the files inside.</li>
<li>Open a file in Notepad and read its second line, which names the columns.</li>
<li>Type the name of the file whose columns include <code>ssn</code>.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-ChildItem C:\PurveX\Shares -Recurse -File | Select-String -Pattern "ssn" -List</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="clients">That is the folder. Type the name of the file inside it.</div>
<div class="ad-miss" data-guess="portfolio-summary-sample.csv|portfolio-summary-sample|kyc-review-log-sample.csv|kyc-review-log-sample">That file is about the same clients but holds no Social Security numbers. Read the column names again.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{client-register-SAMPLE.csv}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>You can't protect data you haven't found. That's why knowing exactly which file holds the most sensitive field is the first step of any data review, and why auditors ask for it before anything else.</p>
</div>
<div>
<span>What to do</span>
<p>Record each sensitive file, where it lives and who owns it. Every later decision about access and monitoring will rest on that list.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cd-02" data-attempts="0">
<span class="ad-mission__num">Task 02 · Warm-up · Data inventory · Low</span>
<h4>Counting the Book</h4>
<p><strong>Situation:</strong> If the register were exposed, the incident team would need to establish how many client records it contains.<br>Compliance wants that count available before an incident.</p>
<p><strong>Task:</strong> Count the clients in the register you found and type the number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Counting the Book" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{8}" data-accept="eight">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Be careful with the first two lines. The first is a banner and the second names the columns, so neither one is a client.</p>
<ul>
<li>Open <code>client-register-SAMPLE.csv</code> in Notepad.</li>
<li>Count the lines that start with a client ID such as <code>C-1001</code>.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>(Get-Content C:\PurveX\Shares\Clients\client-register-SAMPLE.csv | Select-Object -Skip 1 | ConvertFrom-Csv).Count</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="10">That counts the banner and the header row as clients. Count only the lines with a client ID.</div>
<div class="ad-miss" data-guess="9">One of those lines is the header row. Count only the lines with a client ID.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{8}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The count tells the incident team how many records this file contains, but it does not by itself prove which records were exposed or determine any notification duty. Preserve the count with the inventory, then validate the affected data and scope with Compliance if an incident occurs.</p>
</div>
<div>
<span>What to do</span>
<p>Keep the count alongside the file's entry in the data inventory, and update it as the register grows.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cd-03" data-attempts="0">
<span class="ad-mission__num">Task 03 · Warm-up · Compliance · Low</span>
<h4>Waiting on Paperwork</h4>
<p><strong>Situation:</strong> A client whose identity hasn't been verified shouldn't be trading.<br>Compliance wants to know how many reviews are still open before the auditor asks.</p>
<p><strong>Task:</strong> Open the KYC review log in the Compliance folder.<br>Count the clients still awaiting documents and type the number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Waiting on Paperwork" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{2}" data-accept="two">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>KYC stands for "know your customer", which is the check that a client really is who they say they are. To answer this one, read the status column.</p>
<ul>
<li>Open <code>C:\PurveX\Shares\Compliance\kyc-review-log-SAMPLE.csv</code>.</li>
<li>Count the rows whose status is <code>Awaiting documents</code>.</li>
</ul>
<p>In PowerShell:</p>
<ul>
<li><code>Get-Content C:\PurveX\Shares\Compliance\kyc-review-log-SAMPLE.csv | Select-Object -Skip 1 | ConvertFrom-Csv | Group-Object status</code></li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="1">One of them is under enhanced review, which is a different status. Count only Awaiting documents.</div>
<div class="ad-miss" data-guess="3">Enhanced review is a different status from Awaiting documents. Count only the second.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{2}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>C-1004 and C-1008 haven't had their identity confirmed yet. Open KYC reviews are among the first things an auditor samples, and an account trading without a completed review is a finding against the firm.</p>
</div>
<div>
<span>What to do</span>
<p>Send the two open reviews to Compliance with their dates. That way the documents get chased before the audit rather than during it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cd-04" data-attempts="0">
<span class="ad-mission__num">Task 04 · Apply it · Finance · Medium</span>
<h4>One Signature on Every Payment</h4>
<p><strong>Situation:</strong> The auditor will ask who can send the firm's money, and who checks their work.<br>Start with the vendor payments Finance keeps on the share.</p>
<p><strong>Task:</strong> Open the vendor payments file in the Finance folder and find who approved the payments.<br>Type the account name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for One Signature on Every Payment" placeholder="account name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{jordan.ellis}" data-accept="jordan-ellis|jordan ellis">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Read the last column of every row, rather than stopping at the first one.</p>
<ul>
<li>Open <code>C:\PurveX\Shares\Finance\vendor-payments-SAMPLE.csv</code>.</li>
<li>Read the <code>approved_by</code> column on every payment.</li>
<li>Type the account you find there.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="ledgerline">That is a vendor being paid. Read who approved the payments.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{jordan.ellis}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The file records the same approver on every payment, but it does not show whether another control reviewed them. Treat that as a control question to verify in the payment workflow and approval records before calling it a finding.</p>
</div>
<div>
<span>What to do</span>
<p>When you raise it, frame it as a control finding rather than a problem with a person. Payments above a set amount, and every change to where a vendor gets paid, should need a second approver.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cd-05" data-attempts="0">
<span class="ad-mission__num">Task 05 · Apply it · Operations · Medium</span>
<h4>The Batch That Did Not Balance</h4>
<p><strong>Situation:</strong> Operations reconciles each night's settlement batch.<br>The auditor will want to see how exceptions are handled, starting with any still open.</p>
<p><strong>Task:</strong> Open the settlement batches file in the Operations folder and find the batch that did not reconcile.<br>Type its batch number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Batch That Did Not Balance" placeholder="batch number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{sb-2026-1015}" data-accept="sb20261015|2026-1015">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Scan the status column: every batch but one says the same thing.</p>
<ul>
<li>Open <code>C:\PurveX\Shares\Operations\settlement-batches-SAMPLE.csv</code>.</li>
<li>Read the <code>status</code> column and find the row that is not Reconciled.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="2">That is the number of trades that did not match. Type the batch they belong to.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{SB-2026-1015}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Two trades in that batch did not match. That is an exception to investigate, not proof of an error or misdirected money. Check the source records and reconciliation notes, then document who owns the follow-up and how it was resolved.</p>
</div>
<div>
<span>What to do</span>
<p>Make sure the exception has an owner and a ticket. Taylor Osei, who reconciled the batch, should also record how the two trades were resolved.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cd-06" data-attempts="0">
<span class="ad-mission__num">Task 06 · Apply it · Integrity · Medium</span>
<h4>Fingerprint the Register</h4>
<p><strong>Situation:</strong> If anyone edits the client register without permission, the firm needs a way to prove it.<br>A record of the file's hash today is that proof later.</p>
<p><strong>Task:</strong> Take the SHA-256 hash of the client register as it sits on the share, without opening and saving it first.<br>Type the hash.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Fingerprint the Register" placeholder="64 hex characters" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{30a686be6a88e251ecdc84a4addc4336348f7edc32992a36ac2efff9404fcbea}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This is the same check you ran on the installer mirrors in Week 2. Be careful not to open and save the file in an editor first, because saving can change its bytes, and with them its hash.</p>
<ul>
<li>On the domain controller, open PowerShell.</li>
<li>Run <code>Get-FileHash C:\PurveX\Shares\Clients\client-register-SAMPLE.csv -Algorithm SHA256</code>.</li>
<li>Copy the Hash value and paste it here.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="#">A SHA-256 hash is 64 letters and digits. Run Get-FileHash with -Algorithm SHA256 and copy the whole value.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{30a686be6a88e251ecdc84a4addc4336348f7edc32992a36ac2efff9404fcbea}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A recorded hash lets the team check whether the file's bytes have changed since the approved baseline was captured. A mismatch does not identify who changed it or whether the change was authorized, so verify the collection method and compare it with an approved change record before escalating.</p>
</div>
<div>
<span>What to do</span>
<p>Record the hash and the date in the data inventory, and check it on a schedule. Any mismatch without an approved change behind it is an integrity incident.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="cd-07" data-attempts="0">
<span class="ad-mission__num">Task 07 · Stretch · Access control · High</span>
<h4>Who Can Read the Register</h4>
<p><strong>Situation:</strong> Only four people need the register: the two advisors who own the clients, and the two Compliance reviewers who check them.<br>The auditor will ask who else can read it.</p>
<p><strong>Task:</strong> Create a security group named <code>Client Data Readers</code> in AccessLevels holding exactly <code>sam.whitfield</code>, <code>jamie.torres</code>, <code>devon.brooks</code> and <code>morgan.lee</code>.<br>Then inspect the <em>share-level</em> Read permission on <code>Shares</code> and report the group listed there. This is not yet a complete effective-access review.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Who Can Read the Register" placeholder="group name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{domain-users}" data-accept="domain users|purvex\domain users">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Least privilege starts with naming the people who need the data. Build that group, then inspect the share-level permission. A user must also pass the file system permissions, so do not treat this one share entry as proof of effective access.</p>
<ul>
<li>Open Active Directory Users and Computers with Win+R and <code>dsa.msc</code>.</li>
<li>Right-click <code>AccessLevels</code>, choose New → Group, and create <code>Client Data Readers</code> as a Global Security group.</li>
<li>Add the two advisors and the two Compliance reviewers on its Members tab, and nobody else.</li>
<li>In PowerShell, run <code>Get-SmbShareAccess -Name Shares</code> and read the share-level AccountName that has Read.</li>
<li>For a full access review, also inspect the Clients folder's NTFS permissions and compare both permission layers.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="client-data-readers">That's the group you built. The question asks which group the share lets read it today.</div>
<div class="ad-miss" data-guess="everyone|authenticated-users">Read the AccountName on the Shares share itself with Get-SmbShareAccess.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Domain Users}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The share grants Read to <code>Domain Users</code>, which is broader than the four-person group you created. That share permission alone does not establish who can read each file, because the NTFS permissions also apply. Record the share-level finding, inspect the folder ACL, then have the owner approve a least-privilege change and test with an account outside the reader group.</p>
</div>
<div>
<span>What to do</span>
<p>To close it, give <code>Client Data Readers</code> read access to the Clients folder and remove Domain Users from it, then confirm that an account outside the group is refused. Raise the share permissions as a finding alongside the change, so it goes through approval rather than around it.</p>
</div>
</div>
</div>
</div>
