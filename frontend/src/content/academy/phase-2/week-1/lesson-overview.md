<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>Most of an attacker's research happens where you will never see it. What does the part that reaches your logs look like?</p>
</div>

```predict
prompt: An attacker spends two weeks learning about PurveX Financial before trying anything. How much of that work do you expect to find in the firm's own logs?
* Very little of it :: Reading the website, job ads and staff profiles happens on other people's servers. Only the moments the attacker touches PurveX systems leave a trace.
Most of it, if logging is turned on :: Logging only records what reaches the firm's own systems. Research done on LinkedIn or a search engine never does.
why: Reconnaissance is mostly done in public, on systems the firm does not own. The few steps that touch the firm directly are the ones you can catch.
```

### Overview

Last week you learned the job, the five Ws, triage and escalation, checking an AI summary against the evidence, and writing a ticket nobody has to ask about. Now an attacker has picked PurveX Financial, and the rest of Phase 2 follows them from their first piece of research to what they came for. Every case from here on is worked the same way you worked The First Alert.

To do that without drowning in events, analysts lean on a model of how an intrusion unfolds. The one this phase follows is the **Cyber Kill Chain**, which splits an attack into **seven stages**. You will spend one week on each stage, and every week ends with a case worked in your own lab against evidence that is already sitting in your domain controller's logs.

This week starts where every attack starts, with research. We will cover:

<ul>
<li>The seven stages of the kill chain and why defenders use them</li>
<li>What reconnaissance is, and which parts of it a SOC can actually see</li>
<li>How to read a failed sign-in event and what its status codes reveal</li>
</ul>

In the case, you will read a burst of failed sign-ins from your own Security log. Nothing in those events is labeled as an attack, so you will have to read the codes and decide whether someone is guessing names, guessing passwords, or simply forgetting one.

```sort
prompt: Can the SOC see it? Sort each piece of an attacker's research.
level: 1
In the firm's logs: Failed sign-ins for names that do not exist | A scan of the firm's public servers | A Domain Admins lookup run from inside the network
Out of sight: Reading staff profiles on LinkedIn | Searching the firm's job adverts | Looking up the firm's public domain records
```
