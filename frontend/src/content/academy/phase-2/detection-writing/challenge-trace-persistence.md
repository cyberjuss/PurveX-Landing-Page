<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Build the Detection That Would Have Caught It</h3>
<p class="ad-brief__ask">Can you build the detection that would have caught it the first time?</p>
<p>You disabled <code>WindowsDiagnosticsSync</code> by hand in Week 2, but this host still allows outbound traffic by default. A specific block rule is needed to stop this destination.</p>
<ul>
<li>What a standing detection needs to see</li>
<li>The rule you left behind</li>
</ul>
<p>A detection that fires on its own, and the open rule closed.<br>You'll need your hosted lab running, with the domain controller reachable.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 8 solved</span>
</div>

<div class="ad-mission" data-id="tr-01" data-attempts="0">
<span class="ad-mission__num">T · Technique · INC-1150 · Medium</span>
<p><strong>Detection Engineering · Theo Walsh · 10:00 AM</strong><br>You found this by hand in Week 2. Theo Walsh doesn't want another one-off manual hunt the next time it happens, so they want a standing detection for it.</p>
<p><strong>Task:</strong> Name the ATT&CK technique ID this detection hunts, using the same format as the lesson: <code>T####.###</code>.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the ATT&CK technique ID" placeholder="T####.###" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{t1053.005}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You've already named this technique twice, once while reading <code>WindowsDiagnosticsSync</code> in your own lab and again in the Credential Campaign's scheduled-task finding.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="t1110.003|t1110.001">That's a credential-guessing technique like the Password Spraying example in Week 4's ATT&CK lesson. A scheduled task with no owner that keeps relaunching is a different technique.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>T1053.005</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Naming the technique before you write any KQL keeps the detection from becoming a fishing expedition. Once you know you're hunting Scheduled Task persistence, you know the shape of the evidence. It's a process with a flag that hides its window, launching again and again on the same machine.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tr-02" data-attempts="0">
<span class="ad-mission__num">R · Reference · INC-1150 · Medium</span>
<p><strong>Task:</strong> Scope the query to a reasonable time window. This evidence lives in Microsoft Defender for Endpoint's process table, <code>DeviceProcessEvents</code>; a relaunching task is checked over days, not hours. Type only the <code>where</code> clause for a 7-day window.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the Reference where clause" placeholder="where ..." autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{where Timestamp > ago(7d)}" data-accept="where timestamp>ago(7d)">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The lesson used <code>TimeGenerated</code> in <code>SecurityEvent</code>. This is a different table, so use the timestamp column named in the <code>DeviceProcessEvents</code> schema.</p>
<p><code>ago()</code> takes a duration, and this one needs to be measured in days rather than hours.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="ago(24h)">24 hours suits Password Spraying's fast burst. To show the pattern of a task relaunching every 15 minutes, you need a window measured in days.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>where Timestamp &gt; ago(7d)</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A task that relaunches every 15 minutes shows up dozens of times a day, so a 7-day window can show whether the behavior repeats across days. The shorter window used for Password Spraying suits a burst, while this query reads the <code>Timestamp</code> column that <code>DeviceProcessEvents</code> actually provides.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tr-03" data-attempts="0">
<span class="ad-mission__num">A · Aggregate · INC-1150 · Medium</span>
<p><strong>Task:</strong> Turn the raw events into the one count that matters: how many times a hidden-window PowerShell process launched, per device, per day. Filter to <code>powershell.exe</code> with <code>"Hidden"</code> in its command line, then write the <code>summarize</code> line, counting by device and day.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the Aggregate line" placeholder="summarize ..." autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{summarize LaunchCount = count() by DeviceName, bin(Timestamp, 1d)}" data-accept="summarize launchcount=count() by devicename,bin(timestamp,1d)">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The lesson counted distinct accounts from <code>SecurityEvent</code>. Here, count process rows from <code>DeviceProcessEvents</code> and group them by the device and the table's <code>Timestamp</code> column.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="dcount">A spray needed <code>dcount</code> to count the distinct accounts hit from one source. This is the opposite shape, a single device with a plain count, so you aren't counting anything distinct.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>summarize LaunchCount = count() by DeviceName, bin(Timestamp, 1d)</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Getting one row per device per day, with a count, turns "a process launched" into "this process launched 96 times today on this one machine." That number is what Condition runs on in the next step.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tr-04" data-attempts="0">
<span class="ad-mission__num">C · Condition · INC-1150 · Medium</span>
<p><strong>Task:</strong> A task relaunching every 15 minutes produces roughly 96 hidden-window launches a day. An analyst running one script by hand a few times a day should stay well below that. The lesson names a threshold with <code>let</code> before comparing its aggregated count. Using 20 here, type only the <code>let</code> line.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the let threshold line" placeholder="let threshold = ...;" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{let threshold = 20;}" data-accept="let threshold=20;|let threshold=20">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Remember that KQL's <code>let</code> statement needs its trailing semicolon, just as it did in the lesson's example.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="where launchcount > 20|where launchcount>20">That applies a threshold without ever naming it. Define it with <code>let</code> first, the way the lesson's Condition step does.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>let threshold = 20;</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The 20 sits below a true 15-minute relaunch, which comes to about 96 a day, and above the six runs in the patch example below. This is a starting threshold for the supplied examples, not a production-ready value. A team would tune it against its own device and user baselines, then investigate process and scheduled-task evidence before calling an alert malicious.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tr-05" data-attempts="0">
<span class="ad-mission__num">E · Escalation · INC-1150 · Medium</span>
<p><strong>Task:</strong> Decide what happens the moment this detection fires. A confirmed persistence mechanism already running against a domain controller is not routine, but it is not an active breach with a hand on the keyboard either. Type the priority and severity, as the lesson's own example used them: a letter and a word.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the escalation priority and severity" placeholder="P#, severity" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{p2, high}" data-accept="p2,high|p2 high">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think back to how the lesson escalated Password Spraying. It was worked after any open P1, but it wasn't routine enough to wait for P3.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="p1, critical|p1 critical">P1 is reserved for an active breach with confirmed access in progress. What you have here is a foothold that's already sitting there, which is serious, but it isn't that.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>P2, High</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Like Technique, Escalation is never KQL. It's a judgment call you make in advance, and it routes the alert and tells whoever works the queue how quickly to act on it.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="tr-06" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1150 · Medium</span>
<p><strong>Task:</strong> You picked a 7-day window and a threshold of 20 from reasoning alone, so now check the real task by running this on your own domain controller: <code>(Get-ScheduledTask -TaskName "WindowsDiagnosticsSync").Triggers.Repetition.Interval</code>. It returns an ISO 8601 duration such as <code>PT30M</code> for thirty minutes, so read the value yours returns and type the number of minutes it represents.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the real repetition interval in minutes" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{15}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The task object itself still exists, because disabling it in Week 2 removed only its ability to fire, not its definition. Read a value like <code>PT30M</code> as a Period of Time of 30 Minutes, then report the minutes yours actually shows.</p>
<ul>
<li>Open PowerShell on the domain controller.</li>
<li><code>Get-ScheduledTask -TaskName "WindowsDiagnosticsSync"</code> confirms it is still there and now Disabled.</li>
<li><code>.Triggers.Repetition.Interval</code> reads the schedule straight off that trigger.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="pt15m">That's the raw ISO 8601 value. Strip the wrapper and report just the number of minutes it names.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>15</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Until now, every number in this detection came from reasoning about what seemed defensible. This one came straight from the task's definition on your own machine. That means the 7-day window and the threshold of 20 are no longer guesses. They're sized against a real 15-minute interval that produces about 96 launches a day, just as an analyst would size them against a vendor's documented schedule rather than a hunch.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="tr-07" data-attempts="0">
<span class="ad-mission__num">Prove It · INC-1150 · High</span>
<p><strong>Detection Review · Theo Walsh · 11:00 AM</strong><br>Theo Walsh hands you two device summaries from the finished query's output and asks which one this detection fires on.<br><strong>WM-WKS07:</strong> 94 hidden-window <code>powershell.exe</code> launches today.<br><strong>IT-WKS02:</strong> 6 hidden-window <code>powershell.exe</code> launches today, all during a scripted patch run Alex Rivera kicked off by hand.</p>
<p><strong>Task:</strong> Which device does the finished query, with a threshold of 20, fire on? Enter the corresponding letter.<br><strong>A</strong> WM-WKS07 only.<br><strong>B</strong> IT-WKS02 only.<br><strong>C</strong> Both.<br><strong>D</strong> Neither.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for which device the detection fires on" placeholder="A, B, C, or D" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Test each daily count against <code>LaunchCount &gt; threshold</code>, with the threshold set to 20. The supplied results are sample evidence for this exercise, not live output from this lab.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">6 is well under the threshold of 20, so this detection doesn't fire on IT-WKS02.</div>
<div class="ad-miss" data-guess="c">Only one of the two counts clears 20. Check each one against the threshold separately.</div>
<div class="ad-miss" data-guess="d">94 is well past the threshold of 20, so the detection does fire, just not on both devices.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>A. WM-WKS07 only</code></p>
</div>
<div>
<span>Why it matters</span>
<p>94 clears the example threshold while 6 does not. That separates these supplied results, but it does not prove the first device is compromised or the second is safe. In production, validate the query output against process details, task configuration, change records, and the environment's baseline before assigning a verdict.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="tr-08" data-attempts="0">
<span class="ad-mission__num">Close What's Still Open · INC-1150 · High</span>
<p><strong>Detection Review · Theo Walsh · 11:10 AM</strong><br>Disabling <code>WindowsDiagnosticsSync</code> stopped the task. The domain controller still allows outbound traffic by default, so a specific block is needed to contain this destination.</p>
<p><strong>Task:</strong> Add a narrow outbound block for TCP traffic to <code>203.0.113.77:4444</code>. Then disable the redundant allow rule named <code>Windows Update Assistant Network</code>. Verify that your new block rule is enabled and report its state.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the firewall block rule's Enabled state" placeholder="True or False" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{true}" data-accept="enabled">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This host's default outbound action is Allow, so disabling an Allow rule alone would not block the connection. Add a specific Block rule for the destination and port, then disable the redundant training Allow rule as cleanup.</p>
<ul>
<li><code>New-NetFirewallRule -DisplayName "INC-1150 Beacon Block" -Group "PurveX Lab" -Direction Outbound -Action Block -Protocol TCP -RemoteAddress 203.0.113.77 -RemotePort 4444 -Profile Domain</code></li>
<li>Disable the redundant allow rule with <code>Get-NetFirewallRule -DisplayName "Windows Update Assistant Network" | Disable-NetFirewallRule</code>.</li>
<li>Check the block rule with <code>Get-NetFirewallRule -DisplayName "INC-1150 Beacon Block" | Select-Object Enabled, Direction, Action</code>. Confirm the address and port filters with <code>Get-NetFirewallRule -DisplayName "INC-1150 Beacon Block" | Get-NetFirewallAddressFilter</code> and <code>Get-NetFirewallRule -DisplayName "INC-1150 Beacon Block" | Get-NetFirewallPortFilter</code>.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="false|disabled">That is the state of the old Allow rule, not the new containment rule. Confirm that <code>INC-1150 Beacon Block</code> is enabled.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>True</code></p>
</div>
<div>
<span>Why it matters</span>
<p>The detection identifies repeated process activity, and the scoped Block rule prevents this destination even while the task definition remains as evidence. The lab's old Allow entry was not what made outbound traffic possible because the profile already allows it by default. Recording that distinction keeps the incident notes tied to what the firewall actually enforces.</p>
</div>
</div>
</div>
</div>

### Why It Matters

In the lesson, you watched one detection get built from start to finish for Password Spraying. Here you built a second one yourself, for a technique your own lab had already given you real evidence of. That's what turns TRACE from something you've read into something you can do the next time a vague alert needs a standing answer instead of another hour of manual hunting. You pulled the real 15-minute interval from your own task and closed the rule it depended on. That makes this real detection work, not a KQL exercise with a story around it.
