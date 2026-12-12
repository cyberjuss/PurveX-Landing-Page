<div class="ad-brief">
<p class="rd-kicker">Briefing</p>
<h3>The Chain You Already Worked</h3>
<p class="ad-brief__ask">Can you read the pattern underneath four different attacks?</p>
<p>Four attackers came in four different ways this phase.</p>
<ul>
<li>What the four campaigns have in common</li>
<li>Where each one could have been stopped</li>
</ul>
<p>One pattern you can spot in the next attack.<br>There's no new ticket here, so read the four campaigns side by side.</p>
</div>

### Four Ways In, Four Chains

1. **The Credential Campaign.** Exploitation twice over: a wide password spray (T1110.003) against six training accounts, then a narrower, targeted guess (T1110.001) against one real admin account. Installation followed (T1053.005, a scheduled task), then a repeated outbound TCP connection attempt. The lab evidence shows the attempt, not a completed Command and Control session or enough protocol detail to assign a port technique. Actions on Objectives never happened.
2. **The Phishing Chain.** The only one of the four with a Delivery stage: a training attachment modeled on spearphishing (T1566.001), disguised with a double extension (T1036.007). You hashed it and checked the reputation database, then captured a repeated TCP connection attempt to a documentation-only address. That capture does not establish an application protocol or a completed session. The staged data file (T1074.001) was found before any exfiltration occurred.
3. **The Open Door.** No guessing, no attachment. A broad inbound SMB rule exposed the domain controller and made SMB/Windows Admin Shares (T1021.002) a possible entry path. The 4624 evidence shows a network logon from another machine, but does not identify port 445 or prove that the rule was used; a real investigation would correlate file-share or firewall telemetry before assigning the technique. You scoped the rule to the training pod's local IPv4 subnet, preserving required share access while reducing exposure. The campaign then revealed a scheduled task and another repeated outbound connection attempt. A file was staged on a share where it did not belong (T1074.001), but the lab evidence does not show that it left the network.
4. **The Keys to the Domain.** No guess, no attachment and no open door. The attacker used Kerberos as designed, requesting an RC4 service ticket to crack offline (T1558.003, Kerberoasting). Then they asked a domain controller for replication data they had no right to (T1003.006, DCSync). That second step is Actions on Objectives, because the objective was the domain's password hashes. There was no malware, no Installation and no outbound channel to close.

### The Pattern Underneath

When you line the first three up, a pattern appears that no single campaign makes obvious. Each produced repeated outbound TCP connection attempts to a different port, but the lab evidence does not establish a completed Command and Control session. Phishing Chain and Open Door also staged data for possible exfiltration; the evidence does not show it leaving the network. Credential Campaign never reached that stage. The same containment idea applies across the three: restrict the specific unapproved destinations, then verify the block and investigate the persistence mechanism. A broad outbound allowlist may reduce this exposure, but it needs a reviewed inventory and controlled rollout to preserve required domain-controller services. The Keys to the Domain campaign followed a different path and had no outbound channel to block.

The fourth campaign breaks that pattern, and that's the lesson in it. Keys to the Domain never needed a channel out, because it used trusted features of Active Directory from the inside. Watching outbound traffic would never have caught it. Only the domain controller's own audit log could. A defense that works against three chains can still miss the fourth, which is why a SOC watches more than one stage.

### Two Findings That Were Never Part of a Chain

You may have noticed that two tickets from this phase are missing from that list: Approved Overnight, or Not? and Baseline a Team, Then Find Who Breaks It. That's deliberate. For a moment, both looked as if they might belong to one of the campaigns, but neither did. The first was a legitimate sign-in that only sounded like an attack, and the second was ordinary privilege creep that nobody had reviewed in a year. Real SOC and sysadmin work is full of findings like these, running alongside whatever the real campaigns are doing. Telling them apart from the chain is as much a part of the job as working the chain itself.

### Why the First Two Stages Barely Show Up

Reconnaissance and Weaponization barely appear in any of the four campaigns, and that isn't a gap in how this phase was designed. A SOC rarely gets a clear look at either stage. Weaponization happens entirely outside the systems you can see. Reconnaissance usually surfaces only after the fact, as a few odd log entries nobody connects until the rest of the chain is visible. What you've worked through instead is four real campaigns, each with its own artifacts and the stage where it was stopped. That's the whole picture this phase was built to show you.
