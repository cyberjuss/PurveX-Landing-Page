<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>Once an attacker can talk back to a server they control, what's the first thing they do to keep you from noticing anything after?</p>
</div>

### Overview

Command and Control is the stage where a compromised system reaches back out to a server the attacker controls, turning a foothold they can't yet use into one they can actually steer. This week you'll do two things in your own lab: watch what happens when the exact logging you've relied on all phase gets switched off, and read a beacon attempt using the same destination address this course has used since Week 2, this time asking a sharper question about what that evidence can and can't prove.

Disabling logging is usually one of the first things an attacker does once they reach this stage, because every stage that follows, calling home, moving further in, finishing the job, works better unseen. That's worth sitting with directly: the exact 4624s and 4625s you've read all phase can be turned off by one command, and the only thing that catches that is a separate event logging the change itself.

### Questions Answered in This Week

- What does disabling an audit subcategory actually do to the events that subcategory normally generates?
- Which event catches an attacker disabling your logging, and why does that event exist at all?
- What does a repeated outbound connection attempt in a process log prove, and what can it never prove by itself?
- Why does ATT&CK's Command and Control tactic cover more than just the beacon itself?
- How urgent is a finding where an attacker is actively blinding your logging, compared to the stages before it?
