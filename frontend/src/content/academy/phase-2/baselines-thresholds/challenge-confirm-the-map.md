<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Ask the Machine, Not the Lesson</h3>
<p class="ad-brief__ask">Can you read what the domain controller is really listening on?</p>
<p>A lesson names five services, but the machine is the only source you can trust.</p>
<ul>
<li>The real list of listening ports straight off the machine</li>
<li>Proof a port is not just listening but actually answering</li>
</ul>
<p>A map you checked yourself.<br>You'll need your hosted lab running, with the domain controller reachable.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 3 solved</span>
</div>

### Ask the Machine, Not the Lesson

Priya Nair keeps asking what else is running on the domain controller, and "five ports" has never been a satisfying answer. To give her a real one, open PowerShell on the domain controller.

```powershell
Get-NetTCPConnection -State Listen | Sort-Object LocalPort | Select-Object LocalPort, OwningProcess | Format-Table -AutoSize
```

A lesson can tell you what a domain controller is for, but only the machine can tell you what it's running right now on your own pod. Notice that PowerShell isn't asking you to remember anything. It's reading the machine's own state back to you.

The classic tool does the same job on any Windows or Linux box, so learn it too: `netstat -ano` lists every listening socket with the process ID behind it. `Get-NetTCPConnection` is the PowerShell way to ask the same question; `netstat` is the one you'll find already installed on a machine you've never seen before.

Start by finding the five ports you just learned: 53, 88, 389, 445 and 3389. Each one should be in the list.

### Read What the Lesson Left Out

A real domain controller listens on more than five ports, though. Scroll through the rest of the list and you'll see others too: 135, 464, 636, 3268, 9389. Each is a real Windows service with its own job.

<div class="ad-mission" data-id="nm-01" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1147 · Low</span>
<p><strong>Task:</strong> Run the command above. Which port number is Kerberos ticket-checking confirmed listening on, right now, on your own domain controller?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the port Kerberos listens on" placeholder="Port number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{88}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>It's one of the five ports named in the briefing above, so look for it in your own LocalPort column.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="389|445|53|3389">That's one of the other four ports from the briefing. The one you're after is Kerberos.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>88</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The lesson told you Kerberos was on 88, and now PowerShell has confirmed it from the machine's own state, so you no longer have to take the lesson's word for it.</p>
</div>
</div>
</div>
</div>

### Knock on a Port You Depend On

Listening is the machine's word for it. A networking tool lets you knock on the port from a client's side and see whether anything actually answers. `Test-NetConnection` resolves the name over DNS, opens a TCP connection to the port and reports whether the handshake completed, which is the difference between a port being open and a service being reachable.

<div class="ad-mission" data-id="nm-03" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · INC-1148 · Hands-on · Low</span>
<p><strong>Self-Check · Baseline Review · 11:00 AM</strong><br>One extra port in your output, 9389, was never named in the lesson. Think about every <code>Get-ADUser</code>, <code>Get-ADGroupMember</code> and other AD PowerShell command you have run in this course. Each of them had to reach the directory over the network, and 9389 is how.</p>
<p><strong>Task:</strong> From PowerShell on the domain controller, knock on the port: <code>Test-NetConnection dc01 -Port 9389</code>. What does the <code>TcpTestSucceeded</code> line report?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for whether the TCP test to port 9389 succeeded" placeholder="True or False" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{true}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The command prints several lines. The last one, <code>TcpTestSucceeded</code>, is a plain True or False that says whether the connection to the port completed.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="false">A False here would mean nothing answered on 9389, yet every AD cmdlet you have run depended on it. Run the command on the domain controller itself and check the port number is 9389.</div>
<div class="ad-miss" data-guess="9389|88|389">That is a port number. This task wants what the <code>TcpTestSucceeded</code> line reports, which is True or False.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>True</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Port 9389 is Active Directory Web Services, the service the PowerShell AD module has quietly reached through behind every <code>Get-ADUser</code> and <code>Get-ADGroupMember</code> you have run. <code>Get-NetTCPConnection</code> showed it was listening; <code>Test-NetConnection</code> proved a client can actually reach it. A port can be listening and still be unreachable because a firewall drops the request on the way, so a map built from the listening side alone is only half the check.</p>
</div>
</div>
</div>
</div>

### Draw the Conclusion

<div class="ad-mission ad-mission--capstone" data-id="nm-02" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · INC-1149 · Low</span>
<p><strong>Self-Check · Baseline Review · 11:15 AM</strong><br>Your port list came back with entries the lesson never named.</p>
<p><strong>Task:</strong> What does this show about relying on memory alone? Enter the corresponding letter.<br><strong>A</strong> A lesson only has room to teach what matters most, not everything a machine runs.<br><strong>B</strong> That the lesson was wrong, so its five-port list shouldn't be trusted at all<br><strong>C</strong> Any port a lesson leaves out is a sign of compromise.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for what the extra ports tell you" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Remember 9389, which you just found yourself. It's a real, legitimate service that the five-port summary never mentioned.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">The five ports the lesson named are real and correct. It just had no room for every port a domain controller runs, like 9389.</div>
<div class="ad-miss" data-guess="c">9389 is a real, legitimate Windows service, not a sign of compromise. A port the lesson didn't name is one it had no room for.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>A. A lesson only has room to teach what matters most</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A baseline built from memory is a starting point, not the whole picture. A real baseline comes from reading the machine, which is why the next lesson has you build one from your own pod's traffic rather than from a memorized list.</p>
</div>
</div>
</div>
</div>

### Why It Matters

Five ports explain what a domain controller is for, but the real list explains what yours is doing. That is the habit worth keeping from this lab: whenever you can, open the machine and ask it, rather than working from what you remember.
