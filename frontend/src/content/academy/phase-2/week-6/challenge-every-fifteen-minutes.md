<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Every Fifteen Minutes</h3>
<p class="ad-brief__ask">Can you trace the task's check-ins to their destination, find what lets them out, and cut the line without destroying the evidence?</p>
<p>Last week you left OfficeTelemetryAgent running on Riley's instruction so Marcus could see where it calls. He has seen enough. Now the channel gets measured, explained and closed, all from your own lab.</p>
<ul>
<li>Where it calls, and what kind of address that is</li>
<li>The rule that lets it out</li>
<li>How loud it is over a day</li>
</ul>
<p>A Command and Control finding with the line cut and the evidence kept.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="cnc-01" data-attempts="0">
<span class="ad-mission__num">Ticket 01 · Warm-up · C2 Destinations · High · PowerShell · INC-1075</span>
<h4>Where Does It Call?</h4>
<p><strong>Marcus Lee · Threat Intel · 8:00 AM</strong><br>"Start with the attacker's own words. The task's command line says exactly where it goes."</p>
<p><strong>Task:</strong> Read OfficeTelemetryAgent's action.<br>Report the IP address it tries to reach.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Where Does It Call?" placeholder="an IP address" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{203.0.113.91}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the first command in Tools You'll Use. The address follows -ComputerName in the Arguments.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="203.0.113.77|203.0.113.88|203.0.113.104">That address belongs to a different task. Read OfficeTelemetryAgent's own Arguments.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{203.0.113.91}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>203.0.113.91 is the C2 destination, and it becomes the indicator everything else hangs on, the block rule, the hunt across other hosts, and the note to other defenders. Reading it from the task is quick, but treat it as a claim until another source agrees, which is what the next tickets do.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cnc-02" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 02 · Apply it · IP Addressing · Low · Reference · INC-1075</span>
<h4>Whose Address Is It?</h4>
<p><strong>Marcus Lee · Threat Intel · 8:10 AM</strong><br>"My lookup tools return nothing for 203.0.113.91. No owner, no hosting provider, no reports. That range is reserved for something."</p>
<p><strong>Task:</strong> Find the standard that reserves 203.0.113.0/24.<br>Report the RFC number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Whose Address Is It?" placeholder="an RFC number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{5737}" data-accept="rfc5737">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>How Implants Phone Home lists the kinds of address and the RFC behind each one.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="1918|rfc1918">RFC 1918 covers private ranges like 10.x and 192.168.x. 203.0.113.0/24 is in a different reserved list.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{5737}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>RFC 5737 reserves 203.0.113.0/24 for documentation, so it routes nowhere and every check-in times out. That is how your lab keeps a real-shaped beacon harmless. In a real case the address would be public, and Marcus's lookup would tell you who hosts it, which is the first lead toward who is behind it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cnc-03" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · Apply it · Firewall Rules · High · PowerShell · INC-1075</span>
<h4>What Lets It Out?</h4>
<p><strong>Alex Rivera · IT · 8:25 AM</strong><br>"Our outbound policy is supposed to be tight. If that task can reach anything at all, a rule is allowing it."</p>
<p><strong>Task:</strong> List the enabled outbound allow rules that name a specific remote address, and find the one for 203.0.113.91.<br>Report its display name.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for What Lets It Out?" placeholder="a rule name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{Office Telemetry Upload}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the allow-rule command in Tools You'll Use and read the row whose Remote column is 203.0.113.91.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="officetelemetryagent">That is the task. Alex is asking for the firewall rule's name.</div>
<div class="ad-miss" data-guess="windowsupdateassistantnetwork|purvexupdatehelperservice|directoryreplicationsync">That rule allows a different address. Find the one whose Remote is 203.0.113.91.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{Office Telemetry Upload}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>An allow rule named to match the task, permitting exactly its address and port. The attacker disguised the rule the same way they disguised the task. Notice the pattern. Every piece of this intrusion has borrowed a trusted name. Reading what a thing does, rather than what it is called, is the habit that catches all of them.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cnc-04" data-attempts="0">
<span class="ad-mission__num">Ticket 04 · Apply it · C2 Ports · Medium · PowerShell · INC-1075</span>
<h4>On Which Port?</h4>
<p><strong>Marcus Lee · Threat Intel · 8:35 AM</strong><br>"The port matters for the write-up and for the proxy team. What port does it try?"</p>
<p><strong>Task:</strong> Read the port from the task's action or the allow rule.<br>Report the port number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for On Which Port?" placeholder="a port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{9443}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>It follows -Port in the task's Arguments, and it is the Port column on the allow rule.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="443">That is the normal HTTPS port. This channel uses a different one. Read it from the task.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{9443}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>9443 is a port often used for HTTPS on admin consoles, close enough to 443 to look routine at a glance. Two sources, the task and the rule, now agree on the destination and port, so you can state them as fact rather than as what the attacker's own command claimed.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cnc-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 05 · Apply it · Beaconing · Medium · Analysis · INC-1075</span>
<h4>How Loud Is It?</h4>
<p><strong>Riley Grant · Tier 2 Lead · 8:45 AM</strong><br>"The network team wants to know what to search for in yesterday's proxy logs. Last week you found it runs every 15 minutes. How many attempts should they expect in one day from this host?"</p>
<p><strong>Task:</strong> Work out the number of check-ins in 24 hours at that interval, with no jitter.<br>Report the number.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for How Loud Is It?" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{96}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>How many 15-minute gaps fit in an hour? Then multiply by the hours in a day.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="24">That is once an hour. It runs every 15 minutes.</div>
<div class="ad-miss" data-guess="4">That is one hour's worth. Riley asked for a whole day.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{96}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>96 attempts a day, evenly spaced, to one address. In a proxy log that is a column of identical rows 15 minutes apart, and once the network team knows to look for it, they can check every other host the same way. A beacon's regularity is its weakness, and this number is how you turn it into a search.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cnc-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 06 · Apply it · ATT&amp;CK · Medium · MITRE ATT&amp;CK · INC-1075</span>
<h4>Name the Channel</h4>
<p><strong>Marcus Lee · Threat Intel · 8:55 AM</strong><br>"For the report, it's a connection to port 9443 where you'd expect 443. Which technique covers that choice?"</p>
<p><strong>Task:</strong> Find the ATT&amp;CK technique for using a port a protocol does not normally use.<br>Report its ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Name the Channel" placeholder="a technique ID like T1234" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{T1571}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>How Implants Phone Home has a table of C2 choices with their IDs.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1071.001|T1071">That covers using web protocols. Marcus asked about the port.</div>
<div class="ad-miss" data-guess="T1573">That covers encryption. Marcus asked about the port.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{T1571}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>T1571, Non-Standard Port. It is a detection opportunity as much as a label. A firm that only allows web traffic out on 80 and 443 makes this choice fail outright, and a proxy that alerts on HTTPS to unusual ports catches it as it happens.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="cnc-07" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Ticket 07 · Apply it · Containment Decision · High · Incident Response · INC-1075</span>
<h4>Which Step First?</h4>
<p><strong>Alex Rivera · IT · 9:05 AM</strong><br>"I can do one thing right now before my next meeting. Which one?"<br><strong>A</strong> Delete the OfficeTelemetryAgent task<br><strong>B</strong> Add an outbound block for 203.0.113.91<br><strong>C</strong> Delete the Office Telemetry Upload rule</p>
<p><strong>Task:</strong> Choose the step that stops every check-in at once without destroying evidence, then enter the corresponding letter.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Which Step First?" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Cutting the Line explains which change stops traffic from every process at once and leaves the evidence in place.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Deleting the task loses evidence, and anything else the attacker installed could still call the same address.</div>
<div class="ad-miss" data-guess="c">Deleting the rule loses evidence. Disabling it is the right move, but the block is what stops the traffic.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{b}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A block for the destination stops every process on the host from reaching it, including anything you have not found yet. Block rules beat allow rules in Windows Firewall, so it works even before the allow rule is dealt with. The task and the rule both stay as evidence. Containment first, eradication later.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="cnc-08" data-attempts="0">
<span class="ad-mission__num">Ticket 08 · Stretch · Containment · Report to Tier 2 · INC-1075</span>
<h4>Cut the Line</h4>
<p><strong>Riley Grant · Tier 2 Lead · 9:20 AM</strong><br>"Do it properly, with a scoped block named for the ticket, and the attacker's allow rule turned off, not deleted."</p>
<p><strong>Task:</strong> Create an enabled outbound block rule named <code>INC-1075 Beacon Block</code> for 203.0.113.91, and disable the Office Telemetry Upload rule. Then find the ATT&amp;CK tactic ID for Command and Control.<br>Report the tactic ID.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for Cut the Line" placeholder="a tactic ID like TA0001" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{TA0011}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Use the block and disable commands in Tools You'll Use. The tactic ID is in How Implants Phone Home.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="T1571|T1071.001|T1071">That is a technique. Riley asked for the tactic, the column it sits under. Tactic IDs start with TA.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>GTF{TA0011}</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Command and Control, TA0011, is now closed for this destination in two layers, a block that stops the traffic, and the attacker's allow rule turned off so removing the block alone would not reopen it. The block's name points to the ticket, and the task and the old rule are still there for the investigation.</p>
</div>
<div>
<span>What to do</span>
<p>Ask the network team to search for 203.0.113.91 and the 15-minute rhythm on every other host. Next week covers what the attacker was here to take.</p>
</div>
</div>
</div>
</div>
