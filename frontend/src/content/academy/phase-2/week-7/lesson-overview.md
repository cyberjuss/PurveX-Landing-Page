<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>Everything so far was the attacker getting ready. What were they here to do, and can you stop it before it is done?</p>
</div>

```predict
prompt: At a wealth management firm, what is an attacker most likely to want once they have admin rights?
* Client data and the keys to the whole domain :: Client records can be sold or used for fraud, and the domain's passwords let them take whatever else they want later.
Direct access to move money out through the firm's trading or payment systems :: It happens, but transfers are watched closely and are often reversible. Data that can be copied out quietly and sold, plus domain control that unlocks everything else, is the more common prize.
why: Actions on Objectives is the reason the intrusion exists. Knowing what attackers want tells you where to look for the last stage, and what to protect first.
```

### Overview

Every earlier stage was preparation. Reconnaissance chose the target, Weaponization and Delivery got a foothold in front of it, Exploitation got in, Installation made it last and Command and Control gave the attacker a way to steer. **Actions on Objectives** is the stage where they finally do what they came for.

For a firm like PurveX that usually means one of three things, copying client data out, taking the credentials that control the domain, or doing damage such as encrypting files for ransom. Each one has its own evidence, and the earlier you catch it, the less it costs.

We will cover:

<ul>
<li>What attackers come for, and the ATT&amp;CK tactics that describe it</li>
<li>Staging and exfiltration, how stolen data is gathered and moved out</li>
<li>DCSync, a way to copy every password hash in the domain without touching the domain controller's disk</li>
</ul>

In the case, you will find data staged for theft, take it off the share, read evidence of a DCSync, and turn on the auditing that would catch the next one. Then you will step back and look at the whole intrusion, from the first fake name to the last.

```sort
prompt: Actions on Objectives or an earlier stage? Sort each finding.
level: 2
Actions on Objectives: Client records copied into one archive on an IT share | An account replicating password data from the domain controller | Files encrypted with a ransom note
Earlier stage: A scheduled task that beacons every 15 minutes | A password spray against six accounts | A disguised attachment on a share
```

### Where This Week Sits

Each stage below is one week of this phase. Select any stage to see what the attacker does there and how much of it ever reaches your logs.

```killchain
at: 6
```
