<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Three-Minute Job</h3>
<p class="ad-brief__ask">Can you find out what keeps calling the domain controller and shut it down the right way?</p>
<p>Something on web01 calls the domain controller every three minutes, and nobody remembers setting it up.<br>You'll need your hosted lab running. web01 is its Ubuntu server.</p>
<ul>
<li>The scheduled job behind the connection</li>
<li>What it sends and whether it sends it safely</li>
<li>The password and file it hands over</li>
</ul>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 10 solved</span>
</div>

<div class="ad-mission" data-id="w3-06" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · Reading a Capture · High · Wireshark · INC-1057</span>
<h4>Spot the Beacon</h4>
<p><strong>Priya Shah · Operations · 7:40 AM</strong><br>"Before you go digging on the box, show me the traffic itself. Something on web01 reaches the domain controller on a regular beat all night. Watch it on the wire first and tell me what it is."</p>
<p><strong>Task:</strong> Open Wireshark on web01 and capture on <code>ens5</code>.<br>Filter the view to just the domain controller and wait for the next beat.<br>Report what Wireshark names the protocol of the repeating connection.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the protocol of the repeating connection" placeholder="a protocol name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{ldap}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A beacon is a connection that repeats on a schedule, so you spot it by leaving the capture running until the next one lands on its own.</p>
<ul>
<li>Open Wireshark on the web01 desktop and double-click <code>ens5</code>, web01's network card, to start capturing.</li>
<li>Find the domain controller's address so you can filter on it: <code>getent hosts dc01</code> or <code>ping -c 1 dc01</code>.</li>
<li>In the display filter bar type <code>ip.addr == &lt;dc01 IP&gt;</code> and press Enter.</li>
<li>Leave it running. The connection repeats every few minutes, so the next beat arrives within about three, as a short burst of packets to the domain controller.</li>
<li>Each burst opens with a TCP handshake. Read the <strong>Protocol</strong> column on the first packet after it that carries a request. That protocol is the answer.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="smb|smb2">That is the file copy it does straight after. Name the directory lookup it opens each beat with first.</div>
<div class="ad-miss" data-guess="tcp">That is the transport underneath it. Wireshark names the application protocol on top of it in the Protocol column.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{LDAP}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>LDAP is the protocol a computer uses to query and sign in to Active Directory, so what you are watching is web01 signing in to the domain controller over and over, on a fixed schedule, all night. A connection that regular is never a person at a keyboard, which is why it is the first thing worth noticing in a capture. Reading one column told you what the traffic is and where it goes before you touched the box. Notice too that it rides the plain LDAP port, not the encrypted one, because that detail is what makes the next two tickets matter.</p>
</div>
<div>
<span>What to do</span>
<p>Now that the wire has told you what it is, go onto web01 and find the thing that keeps starting it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-01" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Apply it · Scheduled Jobs · High · Cron · INC-1057</span>
<h4>What's Calling Out Every Three Minutes</h4>
<p><strong>Priya Shah · Operations · 7:40 AM</strong><br>"Our monitoring flagged web01 making a short connection to the domain controller every few minutes all night. Nobody on the team remembers setting that up. Before I escalate this as an incident, find out what it actually is."</p>
<p><strong>Task:</strong> Open a terminal on web01 and confirm it can still reach the domain controller.<br>Find the scheduled job behind the recurring connection.<br>Report the name of the script it runs.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What's Calling Out Every Three Minutes" placeholder="a script file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{settlement-push.sh}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A job that runs itself on a schedule with nobody signed in is a cron job, and Ubuntu keeps the ones that are not a single user's own crontab in one folder.</p>
<ul>
<li>Confirm the path first: <code>ping -c 4 dc01</code>.</li>
<li>List what is scheduled: <code>ls /etc/cron.d</code>.</li>
<li>Read the one that does not look like it shipped with the OS: <code>cat /etc/cron.d/purvex-settlement</code>.</li>
<li>That line names how often the job runs and the full path to the script it calls. Report the script's file name, not the schedule.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="purvex-settlement">That is the cron job's own name. Read the line inside it for the script it actually runs.</div>
<div class="ad-miss" data-guess="3">That is how often it runs, in minutes. Report the name of the script, not the interval.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{settlement-push.sh}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A job nobody remembers setting up is exactly how old automation survives past the people who built it. It keeps running long after the reason for it is forgotten, and every run is another chance for whatever it carries to go wrong quietly.</p>
</div>
<div>
<span>What to do</span>
<p>Before touching anything, read what the job actually does. The next ticket finds out who it signs in as and how.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-02" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Common Ports · High · Nmap · INC-1057</span>
<h4>Scan the Door It Knocks On</h4>
<p><strong>Alex Rivera · IT · 8:15 AM</strong><br>"Good, so it's a cron job talking to the directory. Before we look at what it sends, I want to know whether it even has a safe way to send it. Scan the domain controller from web01 and check."</p>
<p><strong>Task:</strong> From web01, run an Nmap version scan of dc01 and read the lines for the two directory ports: plain LDAP and encrypted LDAPS.<br>Report the port where Nmap identifies a working LDAP service.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Scan the Door It Knocks On" placeholder="a port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{389}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>LDAP and its encrypted twin run on two different, well-known ports. A version scan tries to name the service behind each one, and a port can accept a connection without offering anything it can name.</p>
<ul>
<li>Run <code>nmap -sT -sV dc01</code> from a terminal on web01.</li>
<li>Find the lines for 389 and 636 and compare their SERVICE and VERSION columns.</li>
<li>Report the port where Nmap names an LDAP service.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="636">That is the encrypted port. Read its SERVICE column: Nmap can't name a working LDAP service there, because the domain controller has no certificate to start TLS with.</div>
<div class="ad-miss" data-guess="22|80|3389">That port belongs to web01 itself. Scan dc01, the domain controller, not the machine you are scanning from.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{389}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Nmap names Active Directory LDAP on 389. On 636 it finds nothing it can name, often shown as <code>tcpwrapped</code>: the port takes the connection, then drops it, because the domain controller has no certificate to start TLS with. So the job has no working encrypted option, and whatever it signs in with crosses the wire in the clear every three minutes.</p>
</div>
<div>
<span>What to do</span>
<p>Now that you know the bind cannot be encrypted, capture one and see exactly what it exposes.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-03" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · Protocols · Critical · Wireshark · INC-1057</span>
<h4>Capture the Bind</h4>
<p><strong>Alex Rivera · IT · 8:50 AM</strong><br>"Port 389 confirmed. Now capture the job itself, because I want to know exactly what it hands the directory."</p>
<p><strong>Task:</strong> Capture web01's traffic in Wireshark while the job runs.<br>Find the LDAP simple bind and read the password it signs in with.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Capture the Bind" placeholder="the password" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{Autumn2026}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A simple bind sends the account name and password as plain bytes inside the LDAP message, not encrypted and not even Base64. You do not have to wait up to three minutes for the job: sudoers already lets you fire it on demand.</p>
<ul>
<li>Open Wireshark on the web01 desktop and double-click <code>ens5</code>, web01's network card, to start capturing.</li>
<li>In a terminal, trigger the job now: <code>sudo /usr/local/bin/settlement-push.sh</code>.</li>
<li>Back in Wireshark, type <code>ldap</code> in the display filter bar and press Enter. Once the LDAP packets show, click the red Stop button. Keep this capture open for the next ticket.</li>
<li>Click the packet whose Info column reads <strong>bindRequest</strong>. In the middle pane, expand Lightweight Directory Access Protocol → bindRequest → authentication.</li>
<li>The <strong>simple</strong> field there is the password, in plain text.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="svc-settlements">That is the account name signing in. Report the password that goes with it, in the same bind.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Autumn2026}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Nothing here is a bug. LDAP's simple bind has worked exactly this way since before TLS existed, and plenty of old automation still uses it because it has always worked. The only thing protecting this password was whether anyone happened to be capturing traffic at the right three minutes, and you just proved that is not protection at all.</p>
</div>
<div>
<span>What to do</span>
<p>Treat this password as already known to anyone who wanted it. The next ticket takes the account out of service.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-07" data-attempts="0">
<span class="ad-mission__num">Ticket 05 · Apply it · Protocols · Critical · Wireshark · INC-1057</span>
<h4>Follow the Whole Conversation</h4>
<p><strong>Alex Rivera · IT · 9:05 AM</strong><br>"You read the password out of one field. Now show me the rest of what crosses in that bind, in order, the way the two machines exchanged it. Pull the whole stream and tell me the account it signs in as."</p>
<p><strong>Task:</strong> In the capture from the last ticket, right-click the bindRequest packet and choose Follow then TCP Stream.<br>Read the account name the bind signs in with.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the account the bind signs in as" placeholder="an account name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{svc-settlements}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Follow TCP Stream rebuilds both sides of the connection into one readable window, so you see the request and the directory's reply together instead of one packet at a time.</p>
<ul>
<li>Right-click the packet whose Info column reads <strong>bindRequest</strong> and choose <strong>Follow → TCP Stream</strong>.</li>
<li>The account appears as a full directory name in the form <code>name@purvexfinancial.local</code>.</li>
<li>Report just the account's short name, the part before the <code>@</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="autumn2026">That is the password, from the last ticket. This one wants the account name the bind signs in as.</div>
<div class="ad-miss" data-guess="administrator">That is not the account here. Read the name out of the bindRequest in your own capture.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{svc-settlements}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Following the stream shows the whole exchange at once: the account name, the password and the directory's answer, all in the clear in one window. A simple bind hides none of it, so anyone on the path reads the account and its password together, not one lucky field at a time.</p>
</div>
<div>
<span>What to do</span>
<p>You now have the exact account to take out of service. First cut the traffic off at the network so it stops crossing while you arrange that.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-08" data-attempts="0">
<span class="ad-mission__num">Ticket 06 · Contain it · Firewall · Critical · iptables · INC-1057</span>
<h4>Cut the Beacon Off at the Network</h4>
<p><strong>Priya Shah · Operations · 9:20 AM</strong><br>"Disabling the account needs a change window, and I don't want that password crossing the wire one more time while we wait. Stop web01 from reaching the directory on the plain port now, and prove it actually stopped."</p>
<p><strong>Task:</strong> On web01, add a firewall rule that blocks it from reaching dc01 on the plain LDAP port.<br>Trigger the job once more and watch the capture.<br>Report how many LDAP bindRequest packets reach dc01 now.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for how many bindRequests reach the domain controller after the block" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{0}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Blocking the port at web01 is egress filtering: the packet is refused before it ever leaves the machine, so it never reaches the wire the capture is watching.</p>
<ul>
<li>Add the rule: <code>sudo iptables -A OUTPUT -p tcp -d dc01 --dport 389 -j REJECT</code>.</li>
<li>Start a fresh capture in Wireshark on <code>ens5</code> with the display filter <code>ldap</code>.</li>
<li>Trigger the job again: <code>sudo /usr/local/bin/settlement-push.sh</code>.</li>
<li>Count the <strong>bindRequest</strong> packets this time. The connection is rejected locally, so none should appear.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="1|2|3">A bindRequest still reached dc01, so the rule did not catch it. Check that it targets dc01 on port 389 and that you triggered the job after adding the rule.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{0}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This is containment. The account is still live, but the plaintext bind can no longer leave web01, so the exposure stops the moment the rule is in. Blocking the egress port is a network control you can prove worked by looking at the same capture that showed you the problem, rather than hoping it did.</p>
</div>
<div>
<span>What to do</span>
<p>Containment buys time, not a fix. With the traffic stopped, take the account itself out of service and remove the job that kept starting it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-04" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Eradicate · Protocols · Critical · Active Directory · INC-1057</span>
<h4>Take the Account Out of Service</h4>
<p><strong>Priya Shah · Operations · 9:30 AM</strong><br>"If that password has been crossing the network in the clear this whole time, I don't want it trusted again. Disable the account and find out what else that job has been sending."</p>
<p><strong>Task:</strong> Disable <code>svc-settlements</code> in Active Directory.<br>On web01, remove the cron job and the sudo access that let it run unprompted.<br>Report the file the job pulled off the share unencrypted in the same run.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Take the Account Out of Service" placeholder="a file name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{settlement-batch-0930.csv}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The bind was only half the job. Once it is in, the script pulls a file over SMB, and plain SMB does not encrypt the file body either.</p>
<ul>
<li>Disable the account: in Active Directory Users and Computers, find <strong>Service Settlements</strong> in the Service Accounts folder and disable it, or run <code>Disable-ADAccount svc-settlements</code> on the domain controller.</li>
<li>On web01, remove the schedule: <code>sudo rm /etc/cron.d/purvex-settlement</code>.</li>
<li>Remove the access that let it run as root without a password: <code>sudo rm /etc/sudoers.d/purvex-settlement</code>.</li>
<li>Find the file in the capture from the last ticket: change the display filter to <code>smb2</code> and look for <strong>Create Request File</strong> in the Info column, or open File → Export Objects → SMB. If you closed it, capture again and rerun the job.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="finance">That is the share it reads from. Report the file inside it.</div>
<div class="ad-miss" data-guess="autumn2026">That was the password, from the last ticket. This one wants the file the job pulled off the share.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{settlement-batch-0930.csv}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Encrypting the bind would only have protected the password. The file itself, a real settlement batch with account numbers and dollar amounts, left the share over plain SMB in the same run and was just as readable. A fix that only covers the sign-in misses half of what was actually exposed.</p>
</div>
<div>
<span>What to do</span>
<p>Confirm the account no longer signs in and the job no longer fires. If Operations still needs this report, it needs a new account and a new password, plus a protocol that does not hand either one over for free.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="w3-05" data-attempts="0">
<span class="ad-mission__num">Ticket 08 · Stretch · TLS · Critical · Hardening · INC-1057</span>
<h4>Name the Fix</h4>
<p><strong>Jordan Ellis · Finance · 10:30 AM</strong><br>"Operations still wants this report running, but not like that. Before they rebuild it, tell them which protocol closes this by name. That way it does not come back as a new job with the same problem."</p>
<p><strong>Task:</strong> Name the encrypted replacement for the plain LDAP simple bind the job used.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Name the Fix" placeholder="a protocol name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{ldaps}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You already found its port number in the scan, and it was the one that was not open.</p>
<ul>
<li>Plain LDAP runs on 389. Its TLS-wrapped twin runs on 636 and has its own name, not just "LDAP with TLS."</li>
<li>Name that protocol.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="tls|ssl">Those are the general technology. Name the specific LDAP-over-TLS protocol by its own name.</div>
<div class="ad-miss" data-guess="ldap">That is the one that just leaked a password. Name its encrypted replacement.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{LDAPS}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>LDAPS wraps the entire bind in TLS before anything (including the password) ever reaches the wire, the same way HTTPS wraps HTTP. It costs the job nothing it was not already able to do: the account, the password and the query all stay the same. Only the channel changes.</p>
</div>
<div>
<span>What to do</span>
<p>When Operations rebuilds the job, point it at port 636 with LDAPS from the start, and check any other script still binding on 389 before it finds its own INC-1057.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-09" data-attempts="0">
<span class="ad-mission__num">Ticket 09 · Recover · Least Privilege · High · sudoers · INC-1057</span>
<h4>Confirm the Access Is Really Gone</h4>
<p><strong>Priya Shah · Operations · 10:50 AM</strong><br>"Before I sign off on this, prove it to me rather than tell me. The cron job and the sudo rule should both be gone. Try to run it the same way it used to run, and tell me what actually happens now."</p>
<p><strong>Task:</strong> On web01, clear sudo's cached password with <code>sudo -k</code>. Then run the script the way cron would, with nobody there to type a password: <code>sudo -n /usr/local/bin/settlement-push.sh</code>.<br>Report the phrase sudo prints after <code>sudo:</code>.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Confirm the Access Is Really Gone" placeholder="a phrase" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a password is required}" data-accept="password is required|sudo: a password is required">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The sudoers entry was what let this run as root with nobody typing a password. Taking it away puts an authentication step back in front of it.</p>
<ul>
<li><code>sudo -k</code> matters: you typed your password for <code>sudo rm</code> a few minutes ago, and sudo remembers it for 15 minutes.</li>
<li><code>-n</code> tells sudo never to prompt, the way a cron job can't answer one. Read the one line it prints instead.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="command not found|no such file">The script itself is still there. Only the standing permission to run it unprompted was removed. Try running it and read what sudo says.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a password is required}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The sudoers entry was standing root access with no authentication at all, which is exactly what let the job run every three minutes with nobody watching. Now root needs a password, and a job running on its own has nobody to type one, so it stops at this line.</p>
</div>
<div>
<span>What to do</span>
<p>Report this back as proof the access is gone, not just a claim that it is. The same check works for any sudoers entry you're asked to remove.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="w3-10" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 10 · Stretch · Root Cause · Report to the IT Lead · INC-1057</span>
<h4>Name the Real Root Cause</h4>
<p><strong>Alex Rivera · IT · 11:15 AM</strong><br>"Writing up today's incident report. What was the actual root cause here?"<br><strong>A</strong> Two exposures in one run: the plaintext bind and the unencrypted file pull<br><strong>B</strong> A forgotten cron job that nobody reviewed after it was set up<br><strong>C</strong> The plaintext LDAP bind, which exposed the service account's password</p>
<p><strong>Task:</strong> Select the root cause, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Name the Real Root Cause" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Ticket 07 found the password crossing the wire in the clear. The same ticket's own "why it matters" pointed at a second thing crossing in the same run. Name both.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">The job being forgotten is how it survived, but forgetting it isn't what exposed anything. Name what the job actually exposed each time it ran.</div>
<div class="ad-miss" data-guess="c">The bind exposed the password, but it wasn't the only thing the job exposed in the clear. Look for what else crossed the wire in the same run.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{a}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Encrypting the bind alone would have stopped the password leak and left the settlement file itself still crossing the wire unencrypted over plain SMB. A fix that addresses only the part you found first and stops looking is how half a root cause survives a full incident report.</p>
</div>
</div>
</div>
</div>
