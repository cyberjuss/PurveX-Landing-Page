### The Cyber Kill Chain
<!-- art: tree -->

The Cyber Kill Chain is a model introduced in 2011 by Lockheed Martin analysts Eric Hutchins, Michael Cloppert and Rohan Amin. It breaks an intrusion into seven stages that run in order, from first contact to the attacker's final goal. The stage names matter less than the idea underneath them. An attack is a sequence, so breaking the chain at any stage stops everything that would have followed.

Here are the seven stages. Each one gets its own week starting next, with the real evidence a SIEM would hold for it and ten investigations to run against that evidence:

1. **Week 6, Reconnaissance.** The attacker researches the target.
2. **Week 7, Weaponization.** The attacker builds or obtains the tool that will exploit a weakness.
3. **Week 8, Delivery.** The weapon reaches the target.
4. **Week 9, Exploitation.** A weakness gets used.
5. **Week 10, Installation.** The attacker sets up a way to keep the foothold.
6. **Week 11, Command and Control.** The compromised system reaches back out to attacker-controlled infrastructure.
7. **Week 12, Actions on Objectives.** The attacker does what they came for.

Each technique from this phase's ATT&CK lesson sits at one of these stages, and that stage's week names it. A chain of incidents is more dangerous than any one of them read alone. Disable Windows Event Logging (T1562.002), for example, gains the attacker nothing by itself. Its purpose is to make every other stage harder to see.

Not every stage leaves the same amount behind for a SIEM to hold. The stage weeks will show you why two of the seven, Reconnaissance and Weaponization, leave almost nothing.

```order
prompt: Put the seven Cyber Kill Chain stages in order.
Reconnaissance
Weaponization
Delivery
Exploitation
Installation
Command and Control
Actions on Objectives
```

<div class="pv-ref">
<p class="pv-ref__term">The Cyber Kill Chain</p>
<dl>
<dt>1 Reconnaissance</dt><dd>Finding targets (account-name guessing)</dd>
<dt>2 Weaponization</dt><dd>Building the payload, off your network</dd>
<dt>3 Delivery</dt><dd>Getting it in (a phishing attachment)</dd>
<dt>4 Exploitation</dt><dd>Making it run (a guessed password that works)</dd>
<dt>5 Installation</dt><dd>Staying in (a scheduled task)</dd>
<dt>6 Command and Control</dt><dd>Calling home (a beacon)</dd>
<dt>7 Actions on Objectives</dt><dd>Doing the damage (stealing the data)</dd>
</dl>
</div>
