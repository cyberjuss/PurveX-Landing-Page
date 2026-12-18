<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>If an attacker's first look around your network uses the same commands a sysadmin runs every day, what tells you the two apart?</p>
</div>

### Overview

Reconnaissance is the first stage of the Cyber Kill Chain, and it's also the stage a SOC usually can't see at all. Most of it happens off the company's own network: scraping a website, searching LinkedIn, scanning a few exposed ports from the outside. None of that writes a log you'll ever read. What this week covers instead is the recon a SOC genuinely can catch, the kind that happens after an attacker already has some foothold and starts mapping the domain from the inside, because that recon runs real commands on a real machine you log.

Every command this week is one you could run yourself on a real network, because that's exactly what it is: native Windows and Active Directory tools, the same ones a sysadmin uses to do their own job. `whoami`, `net user`, `net group`, `nltest`. Nothing exotic, no malware, no exploit. That's what makes this stage hard to catch cleanly. The evidence tells you a command ran and who ran it. It doesn't tell you what the command's output revealed to whoever ran it, and it's the same shape of evidence whether an administrator ran it on purpose or an attacker ran it to map a network they don't belong on.

This week's ten investigations build one case the way a real one would arrive: an account with no business reason to enumerate the domain runs several discovery commands in quick succession, and you work out from the log alone whether that's reconnaissance or routine administration, which commands prove what, and what a Sysmon event can't tell you no matter how closely you read it.

### Questions Answered in This Week

- Which part of Reconnaissance can a SOC actually see, and which part never shows up in any log?
- What does a Sysmon process-creation event prove about a discovery command, and what does it never prove?
- How do you tell an attacker's domain enumeration apart from a sysadmin's routine work, using only what the log shows?
- Which ATT&CK techniques and tactic cover internal reconnaissance, and how do they map to the Cyber Kill Chain's first stage?
- How urgent is a confirmed recon finding, compared to a confirmed compromise you'll meet in later weeks?
