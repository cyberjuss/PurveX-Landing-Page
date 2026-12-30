```predict
prompt: A model splits an attack into stages. What is the main reason a defender cares which stage an attack has reached?
* Stopping any one stage stops the attack, and earlier is cheaper :: Each stage depends on the one before it. Break the chain early and everything after it never happens.
It tells you how skilled the attacker is :: Reaching a late stage says they went uncaught, not that they are advanced. A skilled attacker stopped at reconnaissance and a clumsy one who reaches exfiltration tell you about your defenses, not their talent.
why: An attack is a sequence where each step needs the last one to have worked. That makes every stage a chance to stop it, and the earlier the chance, the less damage there is to clean up.
```

### The Cyber Kill Chain
<!-- art: layers -->

Lockheed Martin published the **Cyber Kill Chain** in 2011, borrowing the idea from military planning, where a "kill chain" is the sequence of steps needed to reach a target. Their point was simple and still holds. An intrusion is not one event but a series of steps, each one depending on the step before it, so a defender who breaks any link stops everything after it.

Here are the seven stages, in the order an attacker works through them:

| Stage | What the attacker does |
| :---- | :---- |
| Reconnaissance | Researches the target: people, systems, email addresses, exposed services |
| Weaponization | Builds the payload, often pairing malware with an exploit or a lure document |
| Delivery | Sends it: an email attachment, a link, a USB stick, an exposed service |
| Exploitation | Gets code to run or a credential to work on the target |
| Installation | Leaves something behind so access survives a reboot or a password change |
| Command and Control | Opens a channel to give the compromised machine orders |
| Actions on Objectives | Does what they came for: steals data, encrypts it, or takes over the domain |

Notice that the first two stages happen almost entirely on the attacker's side. That matters for how you work, because it means most of the evidence you will ever hold begins at Delivery.

### Walk the Chain

Each stage below is one week of this phase. Select any stage to see what the attacker does there and, the part that decides your job, how much of it ever reaches your logs.

```killchain
at: 0
```

```order
prompt: Put the seven stages of the Cyber Kill Chain in order.
level: 1
Reconnaissance
Weaponization
Delivery
Exploitation
Installation
Command and Control
Actions on Objectives
```

### Why Analysts Use It

The kill chain earns its place on the job in two ways. First, it tells you how worried to be. A burst of failed sign-ins against made-up names is Reconnaissance, which is worth logging and watching. A scheduled task calling an unknown address every fifteen minutes is Command and Control, which means the attacker is already inside and the case needs escalating now.

Second, it tells you where to look next. When you find evidence at one stage, the stages either side of it are where the rest of the story is. If you find persistence, the question becomes how the attacker got in to plant it, and what they have done with it since.

- **Looking back** from a finding asks how the attacker got here
- **Looking forward** asks what they will do with it next
- **The stage itself** sets how fast you escalate

### The Kill Chain and MITRE ATT&CK

This phase also brings in **MITRE ATT&CK**, a public catalog of real attacker behavior. Where the kill chain gives you seven broad stages, ATT&CK breaks behavior into fourteen **tactics** (the goal, such as Discovery or Persistence) and hundreds of **techniques** (the specific method, such as a scheduled task). Each technique has an ID, like **T1053.005** for a scheduled task, which gives analysts a shared name for exactly what they found.

The two models fit together rather than compete. The kill chain is the story of the intrusion, start to finish, while ATT&CK is the dictionary you use to name each step precisely. In this phase, you will place every finding on the chain and name it in ATT&CK, which is how real SOC tickets and reports are written.

```match
prompt: Match each finding to its kill chain stage.
level: 2
Reconnaissance = Failed sign-ins against account names nobody at the firm has
Delivery = An email attachment named invoice.pdf.exe reaches a mailbox
Installation = A new scheduled task appears that nobody in IT created
Command and Control = A machine reaches the same outside address every fifteen minutes
Actions on Objectives = Client records are copied into one archive on an IT share
```

```check
prompt: You find a scheduled task that quietly calls an outside address. Riley, the Tier 2 lead, asks which way you look next. What is the best answer?
level: 2
* Back toward Delivery and Exploitation, to find how it got planted :: The task proves the attacker already had a way in. Finding that way in is what tells you whether they still have it.
Forward only, to see what data was taken :: That matters too, but if you never find the way in, the attacker can simply come back through it.
Nowhere, because deleting the task closes the case :: Deleting it removes one foothold and destroys evidence. It says nothing about how the attacker got in.
why: Every finding sits in the middle of a chain. Looking back finds the entry point you must close, and looking forward finds the damage you must contain.
```
