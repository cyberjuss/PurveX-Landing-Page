<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Map the Network</h3>
<p class="ad-brief__ask">Can you map how PurveX Financial's network works, then use that map to find what's really broken?</p>
<p>It's your first week on the IT team. Before Alex lets you near an incident, he wants a map of the network you'll support, built from the machines themselves. Then the tickets start.</p>
<ul>
<li>Where each machine sits and how it gets out</li>
<li>How names turn into addresses and who answers</li>
<li>Two real faults and one call that isn't a fault at all</li>
</ul>
<p>Both faults found and fixed, and the "internet is down" call closed with evidence.<br>You'll need your hosted lab running, with both machines reachable. In this lab, dc01 also stands in for a staff PC.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 9 solved</span>
</div>

<div class="ad-mission" data-id="w3-11" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · IP Addresses · Low · ip addr</span>
<h4>You Are Here</h4>
<p><strong>Alex Rivera · IT · 8:30 AM</strong><br>Start on web01. Every map starts with "you are here".<br>Write down its address too. You'll need it later today.</p>
<p><strong>Task:</strong> On web01, find its IP address and the size of its network.<br>Report the prefix length, the number after the slash.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for You Are Here" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{24}" data-accept="/24|255.255.255.0">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Every network card has an address and a prefix that says how big its network is.</p>
<ul>
<li>Open a terminal on web01 and run <code>ip addr</code>.</li>
<li>Find the network card <code>ens5</code>. Its address is on the line that starts with <code>inet</code>.</li>
<li>The address ends in a slash and a number. Note the whole address for later, then report the number.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="8|/8">That's <code>lo</code>, the loopback address every machine uses to talk to itself. Look at <code>ens5</code>.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{24}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A /24 means the first three numbers name the network and the last one names the machine. Anything starting <code>10.60.1.</code> is on web01's local network. The <code>10.</code> range is private, so the internet sees web01 under a different, public address.</p>
</div>
<div>
<span>What to do</span>
<p>Keep web01's address. Two tickets later you'll test it from dc01.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-12" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · Warm-up · Routing · Low · ip route</span>
<h4>The Door Out</h4>
<p><strong>Alex Rivera · IT · 8:45 AM</strong><br>Anything that isn't local leaves through one address.<br>Put it on the map.</p>
<p><strong>Task:</strong> Find the router web01 sends traffic to when the destination isn't on its own network.<br>Report its address.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Door Out" placeholder="an IP address" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{10.60.1.1}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A machine keeps a routing table. One line in it covers everywhere that isn't local.</p>
<ul>
<li>Run <code>ip route</code>.</li>
<li>Find the line that starts with <code>default</code>.</li>
<li>The address after <code>via</code> is the default gateway.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="10.60.1.0/24|10.60.1.0">That's the local network itself. Look at the <code>default</code> line.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{10.60.1.1}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Local traffic goes straight to its destination. Everything else goes to the default gateway. When someone can reach the printer but not the internet, the gateway is the first thing to check.</p>
</div>
<div>
<span>What to do</span>
<p>Now map the Windows side. Most of the firm's PCs look like dc01, not web01.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-13" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · DNS · Low · ipconfig</span>
<h4>Who Does dc01 Ask?</h4>
<p><strong>Alex Rivera · IT · 9:00 AM</strong><br><code>ipconfig /all</code> is the first thing you'll run on any PC at this firm.<br>Tell me which DNS server dc01 uses.</p>
<p><strong>Task:</strong> On dc01, run <code>ipconfig /all</code>.<br>Report the DNS server it uses.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Who Does dc01 Ask?" placeholder="an IP address" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{127.0.0.1}" data-accept="::1|localhost" data-lab-answer="dcip">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>ipconfig /all</code> lists every setting a network card got: address, gateway, and where it sends name lookups.</p>
<ul>
<li>Open Command Prompt on dc01 and run <code>ipconfig /all</code>.</li>
<li>Find the adapter that has an IPv4 Address. Skip any that say "Media disconnected".</li>
<li>Read the DNS Servers line.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="10.60.1.1">That's the Default Gateway line. Look for DNS Servers.</div>
<div class="ad-miss" data-guess="169.254.169.253">That's where dc01 forwards names it can't answer itself. It doesn't appear in ipconfig. Read the DNS Servers line.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>dc01 itself: 127.0.0.1, ::1 or its own address</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A domain controller is the firm's DNS server, so it asks itself. Every staff PC should list the domain controller as its DNS server too. A PC pointed at the wrong DNS server can still browse the web but can't find the domain, which turns into "I can't sign in".</p>
</div>
<div>
<span>What to do</span>
<p>Next, prove how close web01 is to dc01.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-14" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · Routing · Low · tracert</span>
<h4>How Close Is web01?</h4>
<p><strong>Alex Rivera · IT · 9:15 AM</strong><br>From dc01, prove web01 is right next to it.<br>How many routers sit between them?</p>
<p><strong>Task:</strong> From dc01, ping web01's address from ticket 1, then trace the route to it.<br>Report how many hops the trace shows.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for How Close Is web01?" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{1}" data-accept="one">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>ping</code> asks whether a machine answers. <code>tracert</code> shows every router the traffic passes on the way.</p>
<ul>
<li>On dc01, run <code>ping</code> followed by web01's address. Four replies mean the two can reach each other.</li>
<li>Run <code>tracert -d</code> followed by web01's address. <code>-d</code> skips name lookups, so it's fast.</li>
<li>Count the numbered lines before "Trace complete".</li>
<li>Then run <code>arp -a</code>. web01's address now sits next to a physical address, which dc01 learned when it pinged.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="0">Count the numbered lines in the <code>tracert</code> output.</div>
<div class="ad-miss" data-guess="2|3|4|5">Make sure you traced web01's address from ticket 1, not an outside address.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{1}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>One hop means there's no router in between. The two machines share a local network and talk directly by physical (MAC) address, which is what <code>arp -a</code> shows. When a trace shows hops you didn't expect, traffic is taking a different path than you think.</p>
</div>
<div>
<span>What to do</span>
<p>Now ask DNS the question every Windows PC asks when it signs in.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-15" data-attempts="0">
<span class="ad-mission__num">Ticket 05 · Apply it · DNS · Medium · nslookup</span>
<h4>Where Is the Directory?</h4>
<p><strong>Alex Rivera · IT · 9:30 AM</strong><br>Every Windows PC finds the domain controller through DNS.<br>Ask DNS the same question a PC asks.</p>
<p><strong>Task:</strong> On dc01, use <code>nslookup</code> to look up the LDAP service record for <code>purvexfinancial.local</code>.<br>Report the port it points to.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Where Is the Directory?" placeholder="a port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{389}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A service record tells a machine which server offers a service and on which port.</p>
<ul>
<li>Run <code>nslookup -type=SRV _ldap._tcp.purvexfinancial.local</code>.</li>
<li>The answer lists a priority, a weight, a port, and the server's name.</li>
<li>Report the port.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="53">53 is the port DNS itself uses. Report the port the record points to.</div>
<div class="ad-miss" data-guess="100|0">That's the weight or the priority. Find the line that says port.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{389}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This is how a Windows PC finds a domain controller: it asks DNS where the LDAP service lives. When joining a PC to the domain fails, DNS is the first suspect.</p>
</div>
<div>
<span>What to do</span>
<p>Port 389 is open on dc01. Find out which program is listening on it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-16" data-attempts="0">
<span class="ad-mission__num">Ticket 06 · Apply it · Ports · Medium · netstat</span>
<h4>Who's Listening?</h4>
<p><strong>Alex Rivera · IT · 9:45 AM</strong><br>Something on dc01 is listening on port 389.<br>Find out which program, so the map says what each port is for.</p>
<p><strong>Task:</strong> Find the process listening on port 389 on dc01.<br>Report the program's name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Who's Listening?" placeholder="a program name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{lsass.exe}" data-accept="lsass">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>netstat -ano</code> lists every connection and listening port with the process ID behind it.</p>
<ul>
<li>Run <code>netstat -ano | findstr :389</code>. Find a line in the LISTENING state.</li>
<li>The last column is the process ID, the PID.</li>
<li>Run <code>tasklist /fi "PID eq </code> followed by that number and <code>"</code> to see the program's name.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="#">That's the PID. Use <code>tasklist</code> to turn it into a program's name.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{lsass.exe}</code></p>
</div>
<div>
<span>Why it matters</span>
<p><code>netstat -ano</code> turns "is anything listening?" into "which program, and which process?". On a domain controller, the directory runs inside <code>lsass.exe</code>, the same process that checks every password. Mapping ports to programs is how you spot a service that shouldn't be there.</p>
</div>
<div>
<span>What to do</span>
<p>The map is done. The tickets are starting to come in.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-17" data-attempts="0">
<span class="ad-mission__num">Ticket 07 · Apply it · Name Resolution · High · nslookup · INC-1151</span>
<h4>Jordan Can't Reach the Intranet</h4>
<p><strong>Jordan Ellis · Finance · 10:00 AM</strong><br>The intranet won't load on my PC. It worked last month.<br>I think IT moved it somewhere?</p>
<p><strong>Task:</strong> In this lab, dc01 stands in for Jordan's PC.<br>On dc01, run <code>ping intranet</code>, then <code>nslookup intranet</code>, and find why they disagree.<br>Report the address <code>ping</code> tried, then remove the cause.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Jordan Can't Reach the Intranet" placeholder="an IP address" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{192.0.2.25}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p><code>ping</code> and <code>nslookup</code> don't look names up the same way. When they disagree, the difference is the clue.</p>
<ul>
<li><code>ping intranet</code> times out, but shows the address it tried in brackets on the first line.</li>
<li><code>nslookup intranet</code> asks the DNS server directly, and DNS has no such name.</li>
<li>So where did <code>ping</code> get an address? Windows checks one local file before it asks DNS.</li>
<li>Open Notepad as administrator, then open <code>C:\Windows\System32\drivers\etc\hosts</code>. Delete the <code>intranet</code> line and save.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="127.0.0.1|::1|@dcip">That's the DNS server <code>nslookup</code> asked. Report the address <code>ping</code> tried.</div>
<div class="ad-miss" data-guess="hosts|hosts file">That's the cause. Now report the address that line sent <code>ping</code> to.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{192.0.2.25}</code></p>
</div>
<div>
<span>Why it matters</span>
<p><code>ping</code> and browsers check the hosts file before DNS. <code>nslookup</code> goes straight to DNS. A stale hosts line sends one PC somewhere wrong while every other PC works, which makes it the classic "only my PC" ticket.</p>
</div>
<div>
<span>What to do</span>
<p>With the line gone, <code>ping intranet</code> now says it can't find the host, which is the truth: the intranet has no DNS record yet. Tell Jordan the old entry was the problem, and pass the missing record to whoever owns the intranet move.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-18" data-attempts="0">
<span class="ad-mission__num">Ticket 08 · Apply it · Firewalls · High · Test-NetConnection · INC-1152</span>
<h4>Riley Can't Open the Report Site</h4>
<p><strong>Riley Kwan · Operations · 10:30 AM</strong><br>The settlement report site on web01 won't open from my PC.<br>Everyone keeps telling me web01 is up.</p>
<p><strong>Task:</strong> In this lab, dc01 stands in for Riley's PC. The site is web01's web server on port 80.<br>From dc01, test web01 by ping and by port 80, and find the rule on dc01 that blocks it.<br>Report the rule's name, then disable it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Riley Can't Open the Report Site" placeholder="a firewall rule name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{PurveX Maint - Block Web Out}" data-accept="Block Web Out">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>"The server is up" and "the service is reachable" are two different tests.</p>
<ul>
<li>In PowerShell, run <code>Test-NetConnection</code> followed by web01's address and <code>-Port 80</code>. The ping succeeds but the TCP test fails, so the machine is up and something is blocking the port.</li>
<li>A block on the PC itself is often an outbound firewall rule. Run <code>Get-NetFirewallRule -Direction Outbound -Action Block -Enabled True | Select DisplayName</code>.</li>
<li>Disable it with <code>Disable-NetFirewallRule -DisplayName</code> followed by the rule's name in quotes, then run the test again.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="80">That's the port being blocked. Report the rule's name.</div>
<div class="ad-miss" data-guess="PurveX Temp - Vendor RDP">That's an inbound rule for remote desktop. You're looking for an outbound block.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{PurveX Maint - Block Web Out}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>"Ping works" only proves the machine is up. <code>Test-NetConnection -Port</code> tests the actual service. When ping works and the port fails, look for a firewall, not a dead server. That one check settles a lot of "is it the network or the app?" arguments.</p>
</div>
<div>
<span>What to do</span>
<p>Run the port test again and check that <code>TcpTestSucceeded</code> now says True. Then tell Riley the site is back, and that the rule was left over from a maintenance window.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="w3-19" data-attempts="0">
<span class="ad-mission__num">Ticket 09 · Stretch · Troubleshooting · Medium · ping and curl</span>
<h4>"The Internet Is Down"</h4>
<p><strong>Priya Nair · Help Desk · 11:00 AM</strong><br>Someone in Operations says the internet is down on web01. They tried to ping Google and got nothing back.<br>Can you check before I escalate it?</p>
<p><strong>Task:</strong> From web01, ping <code>8.8.8.8</code>, then load <code>https://www.google.com</code> with curl.<br>Report the packet loss the ping shows, as a percentage.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for The Internet Is Down" placeholder="a percentage" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{100}" data-accept="100%">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Ping and a web page use different kinds of traffic. One can fail while the other works.</p>
<ul>
<li>Run <code>ping -c 4 8.8.8.8</code> and read the summary line at the end.</li>
<li>Run <code>curl -I https://www.google.com</code>. A line starting <code>HTTP/</code> means the web works.</li>
<li>Ping fails and the web works. Report the ping's packet loss.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="0|0%">Check the summary line at the end of the ping. Did any replies come back?</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{100}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The firewall only lets the lab out on the web ports, 80 and 443. Ping uses ICMP, which isn't allowed out, so it fails while browsing works. "Ping fails" doesn't mean "the internet is down".</p>
</div>
<div>
<span>What to do</span>
<p>Tell Priya the internet is up, show her the curl result, and close the ticket. Your map now covers addresses, the gateway, DNS, the path between machines, and who listens on what. The next challenge uses it in a real incident.</p>
</div>
</div>
</div>
</div>
