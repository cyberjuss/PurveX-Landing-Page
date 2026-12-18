<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>If an attacker builds their weapon somewhere you can never watch, what can you still find out about it before it ever reaches you?</p>
</div>

### Overview

Weaponization is the one stage of the seven where this phase can't hand you a log to hunt through, and it's honest to say so up front rather than inventing evidence that wouldn't exist in a real SOC either. An attacker builds or buys their tool on their own infrastructure, matched to a specific weakness they found during Reconnaissance, entirely off any system you monitor. No SIEM query reaches it. That's not a gap in this course. It's a real limit of the job, and knowing where that limit sits is as useful as knowing where it doesn't.

What a SOC does instead is work with what becomes public once someone else finds the same weakness: a CVE advisory, a vendor's patch notes, a security researcher's writeup of a tool like Cobalt Strike or a commodity malware family. None of that tells you what a specific attacker built for a specific target. It tells you what's possible, which weaknesses are worth watching for, and what delivering a weapon built around a given CVE tends to look like once it reaches Delivery, the stage you'll cover next. This week's investigations work with that kind of public information instead of log data, because that's genuinely the evidence this stage leaves you.

### Questions Answered in This Week

- Why can't a SOC watch the Weaponization stage directly, no matter how good its tooling is?
- What is a CVE, and what does it take to turn one into something an attacker can actually use?
- What's the difference between a proof-of-concept exploit and a weaponized one?
- How does ATT&CK's Resource Development tactic name what happens at this stage?
- What should a SOC do with Weaponization-stage intelligence, if it can't detect the stage itself?
