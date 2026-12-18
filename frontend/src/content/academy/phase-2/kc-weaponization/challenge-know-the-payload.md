<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>Know the Payload Before It Ever Arrives</h3>
<p class="ad-brief__ask">Can you read a real advisory and know what it means for your SOC before any alert fires?</p>
<p>A new CVE just published, and no alert exists for it yet, because nothing has been delivered to you.</p>
<ul>
<li>What the advisory actually says</li>
<li>Proof-of-concept versus a weaponized tool</li>
<li>The one move that beats Weaponization every time</li>
</ul>
<p>A patched environment before an attacker's tool ever shows up.<br>This uses real, public advisory facts, not evidence from your own lab. This stage leaves none.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 6 solved</span>
</div>

### Read the Advisory

<div class="ad-mission" data-id="kcw-01" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Advisory Review · INC-1170 · Critical</span>
<p><strong>Public Advisory · CVE-2021-44228 ("Log4Shell") · December 2021</strong><br>A remote code execution flaw in Apache Log4j, a Java logging library used across an enormous range of enterprise software, let an attacker trigger a lookup that fetched and ran attacker-controlled code just by getting a crafted string logged. It affected Log4j versions 2.0-beta9 through 2.14.1 and carried the maximum CVSS base score.</p>
<p><strong>Task:</strong> What is the maximum CVSS base score, the one this advisory carried?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the CVSS base score" placeholder="a number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{10.0}" data-accept="10|10.0">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>CVSS scores run from 0.0 to 10.0. This advisory names the top of that scale.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>10.0</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A 10.0 means an attacker needs almost nothing to exploit it: no special access, no user interaction, and the impact is total. That combination is exactly why Log4Shell was weaponized within days of disclosure, far faster than most CVEs ever are.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcw-02" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Advisory Review · INC-1170 · Critical</span>
<p><strong>Task:</strong> The advisory names 2.0-beta9 through 2.14.1 as affected. The fix shipped in the very next version. Name it.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the first patched version" placeholder="a version number" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{2.15.0}" data-accept="2.15">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>The affected range ends at 2.14.1. The patched version is simply the next release after it.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>2.15.0</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Reading the exact patched version is what turns an advisory into an action. Upgrading to anything at or past this version closes the weakness the whole Weaponization stage would otherwise have depended on.</p>
</div>
</div>
</div>
</div>

### Tell a Proof-of-Concept From a Weapon

<div class="ad-mission" data-id="kcw-03" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Threat Intel · INC-1171 · Medium</span>
<p><strong>Task:</strong> Within hours of this advisory, researchers published code online that demonstrated the flaw was real and exploitable. Was that published code, by itself, a weaponized attack tool? Enter the corresponding letter.<br><strong>A</strong> Yes. Any code that proves an exploit works is already weaponized.<br><strong>B</strong> No. It's a proof-of-concept, built to demonstrate the flaw. Turning it into something reliable against a real target, without crashing it or getting caught, is separate work.<br><strong>C</strong> No, because no code was ever published for this CVE.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for proof-of-concept versus weaponized" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Think back to this week's lesson: a proof-of-concept proves a flaw is real. Reliably weaponizing it against a specific, real target is a further step.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Proving a flaw is real and building a reliable weapon against a live target are different amounts of work, which is why this lesson draws a line between the two.</div>
<div class="ad-miss" data-guess="c">Public proof-of-concept code for Log4Shell was published and is extensively documented. The question is what that code actually was, not whether it existed.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. A proof-of-concept, not yet a weapon</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This is the exact distinction this week's lesson draws. A proof-of-concept demonstrates the flaw. Weaponizing it, reliably, against a real target, without crashing it or alerting anyone, is the separate engineering work this whole stage describes.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission" data-id="kcw-04" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Threat Intel · INC-1171 · Medium</span>
<p><strong>Task:</strong> An attacker downloads that published proof-of-concept and adapts it for their own campaign, rather than writing an exploit from scratch. Which ATT&CK Resource Development sub-technique best names that? Use the <code>T####.###</code> format.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the Resource Development sub-technique" placeholder="T####.###" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{t1588.005}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>This week's lesson named two paths.</p>
<ul>
<li>Develop Capabilities: something built from scratch.</li>
<li>Obtain Capabilities: something taken from somewhere else, like a published PoC.</li>
</ul>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="t1587.004">Develop Capabilities covers building an exploit from scratch. Downloading a published proof-of-concept and adapting it is obtaining one, not developing one.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>T1588.005</code></p>
</div>
<div>
<span>Why it matters</span>
<p>Obtain Capabilities: Exploits covers exactly this path: taking something already public and adapting it, which is far faster than building an exploit from nothing. That speed is part of why Log4Shell saw real exploitation attempts within days of disclosure.</p>
</div>
</div>
</div>
</div>

### Decide What a SOC Actually Does Here

<div class="ad-mission" data-id="kcw-05" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">SOC Response · INC-1172 · Critical</span>
<p><strong>Task:</strong> This advisory published before any alert, any delivered payload, or any exploitation attempt reached your organization. What's the single highest-leverage action a SOC can take at this stage? Enter the corresponding letter.<br><strong>A</strong> Wait for a detection to fire before doing anything.<br><strong>B</strong> Identify every system running an affected Log4j version and upgrade to 2.15.0 or later now, before any weaponized tool has a reason to show up.<br><strong>C</strong> Nothing. This stage can't be defended against by definition.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the highest-leverage action against a published CVE" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>You can't watch the attacker build their weapon, but you can remove the weakness it depends on before it ever arrives.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">Waiting for a detection means waiting until Delivery or Exploitation, by which point the weakness has already been reached, not removed.</div>
<div class="ad-miss" data-guess="c">You can't watch this stage happen, but that's not the same as having no move available. Patching removes what the stage depends on.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. Patch now</code></p>
</div>
<div>
<span>Why it matters</span>
<p>You can never watch an attacker build their weapon. You can make sure the weakness it's built around no longer exists on your systems by the time it's finished. That's the entire lesson's point: this stage is invisible, but it isn't undefeatable.</p>
</div>
</div>
</div>
</div>

<div class="ad-mission ad-mission--capstone" data-id="kcw-06" data-attempts="0" data-hands-on="false">
<span class="ad-mission__num">Patch Prioritization · INC-1172 · Critical</span>
<p><strong>Task:</strong> A 10.0 CVSS score sits in the top band of the standard CVSS severity scale. Name that band, as CVSS itself labels any score from 9.0 to 10.0.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the CVSS severity band for a 10.0 score" placeholder="one word" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{critical}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>CVSS labels 0.1–3.9 Low, 4.0–6.9 Medium, 7.0–8.9 High, and one band above that for anything 9.0 and up.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Critical</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A Critical rating is what should move a patch like this to the top of the queue, ahead of routine maintenance, even with no alert, no evidence of exploitation, and nothing in your own SIEM to point at yet.</p>
</div>
</div>
</div>
</div>

### Why It Matters

Nothing in this week came from your own lab, because this is the one stage that genuinely leaves nothing there to find. What you worked with instead was exactly what a real SOC works with at this stage: a public advisory, read closely enough to turn into a patch before an attacker's tool ever has a reason to show up.
