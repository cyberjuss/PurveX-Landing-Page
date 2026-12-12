<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>What the Firewall Does With What You Never Mentioned</h3>
<p class="ad-brief__ask">Can you read what the firewall does with traffic nobody mentioned?</p>
<p>Every firewall has already made a choice for traffic you never wrote a rule for.</p>
<ul>
<li>The domain controller's real default for inbound and outbound traffic</li>
</ul>
<p>You know what the machine allows before you add a rule.<br>You'll need your hosted lab running, with the domain controller reachable.</p>
</div>

<div class="ad-progress">
<div class="ad-progress__track"><div id="ad-progress-bar" class="ad-progress__bar"></div></div>
<span id="ad-progress-label" class="ad-progress__label">0 / 3 solved</span>
</div>

### Ask the Firewall What It Actually Does by Default

Alex Rivera wants the domain controller's own default written down for the audit file, rather than assumed. To read it, open PowerShell on the domain controller.

```powershell
Get-NetFirewallProfile -Profile Domain | Select-Object Name, DefaultInboundAction, DefaultOutboundAction
```

Notice that two different answers sit side by side here, and they are meant to be different: one direction is permissive and the other restrictive, unless a specific rule says otherwise. Read which is which off your own domain controller rather than assuming it, because writing down what the machine actually does is the whole point of the audit line.

<div class="ad-mission" data-id="sm2-03" data-attempts="0">
<span class="ad-mission__num">Hands-on · INC-1131 · Low</span>
<p><strong>Task:</strong> After running the command above, what does your domain controller's Default Outbound Action report?</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for the default outbound action" placeholder="Allow or Block" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{allow}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Read the DefaultOutboundAction column in the PowerShell output, not DefaultInboundAction, because the two are deliberately different.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="block">That describes the inbound default on this machine, not outbound. Read the DefaultOutboundAction column specifically.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>Allow</code></p>
</div>
<div>
<span>Why it matters</span>
<p>This host's outbound default is Allow, so traffic is permitted unless a matching rule blocks it. The seeded outbound Allow rules do not grant a new exception here. A restrictive environment can set outbound to Block and maintain explicit Allow rules, but that policy needs an approved inventory of required services.</p>
</div>
</div>
</div>
</div>

### Trace a Consequence

<div class="ad-mission" data-id="sm2-06" data-attempts="0">
<span class="ad-mission__num">Ticket 02 · INC-1132 · Medium</span>
<p><strong>Detection Engineering · Design Question · 3:00 PM</strong><br>Later this phase you will find a scheduled task quietly reaching out to an address nobody approved, and nothing stops it.</p>
<p><strong>Task:</strong> If the default changed to Block but the matching outbound Allow rule stayed enabled, would that alone stop this connection? Enter the corresponding letter.<br><strong>A</strong> No. The explicit Allow rule still permits matching traffic, so remove that rule or add a matching Block rule.<br><strong>B</strong> Yes. A default Block always overrides every Allow rule.<br><strong>C</strong> The firewall cannot restrict a scheduled task's network traffic.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for whether changing the default would stop traffic while an explicit Allow rule remains" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{a}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>Read both the profile default and the matching rule. A default action applies when no rule matches, so check whether the specific Allow rule remains enabled.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="b">The default applies when no rule matches. An explicit Allow rule can permit matching outbound traffic even when the default is Block.</div>
<div class="ad-miss" data-guess="c">The firewall can control task traffic. Compare the specific rule with the profile default.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>A. No, the matching Allow rule would still permit it</code></p>
</div>
<div>
<span>Why it matters</span>
<p>A default Block does not override a matching explicit Allow rule. Remove the unneeded Allow or add a specific Block rule, which takes precedence over a conflicting Allow. A broader outbound allowlist still needs an approved inventory and change plan so required directory or management traffic keeps working.</p>
</div>
</div>
</div>
</div>

### Name the Trade-Off

<div class="ad-mission ad-mission--capstone" data-id="sm2-04" data-attempts="0">
<span class="ad-mission__num">Ticket 03 · INC-1133 · Medium</span>
<p><strong>Security Architecture Review · Policy Question · 3:30 PM</strong><br>Alex Rivera is presenting your audit finding to the architecture review board. Explain to Alex, in plain terms, why the domain controller allows outbound traffic by default but refuses inbound traffic by default.</p>
<p><strong>Task:</strong> What trade-off does that difference create? Enter the corresponding letter.<br><strong>A</strong> Nothing, the two defaults are functionally identical.<br><strong>B</strong> Blocking inbound by default stops strangers from reaching in, while allowing outbound by default trusts the machine's own software not to call out to somewhere it should not.<br><strong>C</strong> Outbound is allowed by default because outbound traffic can never carry anything malicious.</p>
<div class="ad-guess">
<input type="text" class="ad-guess__input" aria-label="Answer for what the two defaults trade off" placeholder="A, B, or C" autocomplete="off" autocapitalize="off" spellcheck="false">
<button type="button" class="ad-guess__submit" data-answer="gtf{b}">Submit</button>
<button type="button" class="ad-hint__btn">Hint</button>
</div>
<div class="ad-hint__text">
<p>A default Block stops traffic only when no Allow rule matches, so the specific exception must be reviewed as well as the profile setting.</p>
</div>
<p class="ad-guess__feedback"></p>
<div class="ad-miss" data-guess="a">You just read the two settings directly from the machine: Block for inbound, Allow for outbound. They are not the same value.</div>
<div class="ad-miss" data-guess="c">The scheduled task's beacon was outbound traffic, and it was not harmless. Outbound traffic can carry the kind of thing that question was about.</div>
<div class="ad-flag">
<div class="ad-break">
<div>
<span>Answer</span>
<p class="ad-flag__code"><code>B. Blocking inbound by default stops strangers from reaching in, while allowing outbound by default trusts the machine's own software not to call out to somewhere it should not</code></p>
</div>
<div>
<span>Why it matters</span>
<p>That trust is what an unapproved connection can exploit. This host permits outbound traffic unless a rule blocks it. For this known destination, add a specific Block rule or remove the matching Allow rule. A default-Block allowlist is a broader architecture change that needs an inventory, testing, and change approval.</p>
</div>
</div>
</div>
</div>

### Why It Matters

A default is a decision that nobody has to remember to make again, so it quietly shapes everything that follows. Reading it straight from the machine, rather than assuming it, is how you know what you're defending before the first alert ever fires.
