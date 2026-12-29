<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>The attacker got in once. What did they leave behind so they never have to break in again?</p>
</div>

```predict
prompt: IT resets the password the attacker used. Is the attacker out?
* Not necessarily, because they may have set up another way back in first :: A reset closes the door they came through, not any door they built while inside.
Yes, the password was their only way in :: It was their way in. Attackers who get in usually add a second way back straight away.
why: Installation is the stage where the attacker makes their access survive a reboot, a password reset or a patch. Finding it is what turns "we reset the password" into "they are out".
```

### Overview

Breaking in takes effort, and attackers do not want to repeat it. So once they are in, one of their first jobs is to **install a way back**, something that runs again by itself, or an account that keeps working after the first one is fixed. Lockheed Martin's kill chain calls this stage **Installation**, and ATT&CK files the techniques under **Persistence (TA0003)**.

**Persistence** is what makes an incident long. An attacker without it can be cleared out with a **password reset**. An attacker with it comes back that night, and the firm finds out only when something else goes wrong weeks later.

We will cover:

<ul>
<li>The places Windows runs things automatically, and why attackers use them</li>
<li>Scheduled tasks, the most common of those places, and how to read one</li>
<li>Persistence through accounts and group memberships, which needs no program at all</li>
</ul>

In the case, you will find a **scheduled task** disguised as Office software, work out how it runs and with what rights, and remove a **privilege an attacker granted** without anyone noticing.

```sort
prompt: Persistence or not? Sort each finding.
level: 2
Persistence: A new scheduled task that runs PowerShell every 15 minutes | An account added to Server Admins with no change ticket | A new service set to start automatically
Not persistence: A single failed sign-in | A file that was opened once and deleted | A phishing email in the junk folder
```

### Where This Week Sits

Each stage below is one week of this phase. Select any stage to see what the attacker does there and how much of it ever reaches your logs.

```killchain
at: 4
```
