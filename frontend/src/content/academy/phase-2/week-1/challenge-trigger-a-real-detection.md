<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Prove the Signature Match, Then Find Its Limit</h3>
<p class="ad-brief__ask">Can you trigger a real antivirus alert and read what it caught?</p>
<p>Antivirus matches files against known signatures.</p>
<ul>
<li>A file real enough to match a signature</li>
<li>What the alert records and where it stops</li>
</ul>
<p>You know what a signature catches and what it misses.<br>You'll need your hosted lab running. Defender is on by default.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 3 solved</span>
</div>

### Create the File

Noor Ahmadi wants proof that Windows Defender is working, not just switched on. The industry's standard way to check that safely is the EICAR test file, a harmless string that every antivirus product agrees to treat as malware. Open PowerShell on the domain controller and write it to a file.

```powershell
'X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*' | Out-File -Encoding ascii C:\Users\Public\eicar-test.com
```

Now watch closely. Defender's real-time protection usually reacts within a second or two, and often it acts before the command has even finished.

### Confirm It, Either Way

Check whether the file is still there. If it has already disappeared, Defender caught it the moment it was written. If it's still sitting there, scan it directly so Defender gets a look at it.

```powershell
if (Test-Path "C:\Users\Public\eicar-test.com") {
    Start-MpScan -ScanType CustomScan -ScanPath "C:\Users\Public\eicar-test.com"
}
```

Whichever way it went, Defender records a detection for the test file. Filter by the file path so you do not accidentally report an older, unrelated threat, then look up the numeric threat ID in Defender's catalog.

```powershell
$detection = Get-MpThreatDetection |
    Where-Object { $_.Resources -match 'eicar-test\.com' } |
    Sort-Object InitialDetectionTime -Descending |
    Select-Object -First 1
Get-MpThreatCatalog -ThreatID $detection.ThreatID |
    Select-Object -ExpandProperty ThreatName
```

<div class="ad-mission" data-id="mw2-03" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1134 · Low</span>
<p><strong>Task:</strong> Run the command above. What threat name does Windows Defender report for the file you just created?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the threat name Defender reports" placeholder="Threat name" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{eicar test file}" data-accept="virus:dos/eicar_test_file|eicar_test_file">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Filter detections by the <code>eicar-test.com</code> resource path first. <code>Get-MpThreatDetection</code> records a numeric ThreatID; the command looks that ID up in <code>Get-MpThreatCatalog</code> to retrieve its ThreatName.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="eicar">Give the full threat name Defender printed, not just the file's own common nickname.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Virus:DOS/EICAR_Test_File</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Defender matched the harmless EICAR test string against its antivirus test signature. This confirms the detection path works; it does not mean the lab created or found active malware. The test is deliberately recognized without needing to observe file behavior.</p>
</div>
</div>
</div>
</div>

### Weigh Two Verdicts

<div class="ad-mission" data-id="mw2-05" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · INC-1135 · Medium</span>
<p><strong>SOC Analyst · Triage Question · 11:40 AM</strong><br>A hash lookup on a suspicious file would also return VirusTotal's combined verdict from more than seventy engines at once. Suppose Defender alone had said "no threat found," but a VirusTotal lookup showed 68 of 70 engines flagging the same file.</p>
<p><strong>Task:</strong> How should an analyst weigh these results? Enter the corresponding letter.<br><strong>A</strong> Trust Defender alone, since it is installed on the endpoint.<br><strong>B</strong> Treat broad multi-engine agreement as stronger corroborating evidence than one clean verdict, then validate it with file, source, and endpoint context.<br><strong>C</strong> Ignore both results and reverse-engineer the file by hand before taking any other step.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for which verdict an analyst should trust more" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A clean verdict from one engine is not conclusive. Broad agreement is useful corroboration, but reputation results still need context and validation.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">The local engine's verdict matters, but one clean result does not outweigh broad contradictory evidence by itself. Investigate the file and endpoint context.</div>
<div class="ad-miss" data-guess="c">Use the available reputation result to guide triage while collecting file and endpoint evidence. Full reverse engineering is not a prerequisite for weighing the alert.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. Treat multi-engine agreement as corroborating evidence</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Broad agreement raises confidence that the file is malicious, but reputation services can produce false positives and may lack context about where a file came from or how it behaved. Treat the result as corroborating evidence, preserve the file's hash and source, and check endpoint activity before deciding what happened.</p>
</div>
</div>
</div>
</div>

### Know the Limit

<div class="ad-mission ad-mission--capstone" data-id="mw2-04" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · INC-1136 · Medium</span>
<p><strong>Security Architecture · Design Question · 1:00 PM</strong><br>PurveX Financial's security team is deciding whether signature-based antivirus alone is enough coverage. A real attacker rarely ships malware that exactly matches a known signature.</p>
<p><strong>Task:</strong> What does this mean for antivirus alone? Enter the corresponding letter.<br><strong>A</strong> Nothing, antivirus catches everything a file-based threat can do.<br><strong>B</strong> A new or slightly altered file can pass straight through signature matching, which is why EDR watches behavior instead of only matching files.<br><strong>C</strong> Antivirus is obsolete and should be disabled.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for what this means for antivirus alone" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>EICAR was caught instantly because its signature is known in advance, on purpose. Ask yourself whether the same is true of a real attacker's file.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">EICAR only caught instantly because its signature was already known. A file nobody has seen before has no signature to match yet.</div>
<div class="ad-miss" data-guess="c">Catching known threats instantly, the way EICAR just did, is still real value. The gap is only for what is not known yet.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. A new or slightly altered file can pass straight through signature matching, which is why EDR watches behavior instead of only matching files</code></p>
</div>
<div>
<span>Why it matters</span>
<p>EICAR was caught instantly because its signature is known on purpose. A real attacker is counting on the opposite, a file nobody has catalogued yet. Closing that gap is what EDR is for, because it watches what a program does rather than what it looks like.</p>
</div>
</div>
</div>
</div>

### Why It Matters

You have just watched signature-based detection do exactly what it was built to do, which is catch something it already knows. In the next lab, you will come at it from the other side and watch a process behave suspiciously, because behavior is what catches the file nobody has seen before.
