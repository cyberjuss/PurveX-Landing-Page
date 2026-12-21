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

In Phase 1 you learned the firm you protect, built its domain controller and worked its help desk. That work taught you what normal looks like at PurveX Financial, which is exactly what you need now, because Phase 2 is about the other side of the desk. An attacker has picked the firm, and your job as a Tier 1 analyst in the security operations centre (SOC) is to notice them, understand how far they got and stop them going further.

To do that without drowning in events, analysts lean on a model of how an intrusion unfolds. The one this phase follows is the Cyber Kill Chain, which splits an attack into seven stages. You will spend one week on each stage, and every week ends with a case worked in your own lab against evidence that is already sitting in your domain controller's logs.

This week starts where every attack starts, with research. We will cover:

<ul>
<li>The seven stages of the kill chain and why defenders use them</li>
<li>What reconnaissance is, and which parts of it a SOC can actually see</li>
<li>How to read a failed sign-in event and what its status codes reveal</li>
</ul>

The case then hands you a burst of failed sign-ins from your own Security log. Nothing in those events is labelled as an attack, so you will have to read the codes and decide what the pattern means.

By the end of the week, you should be able to look at a run of failed sign-ins and answer three questions:

<ul>
<li>Do these accounts exist?</li>
<li>Is someone guessing names, guessing passwords, or simply forgetting one?</li>
<li>Has anything succeeded yet?</li>
</ul>

Those answers decide whether you log it and keep watching, or escalate it now.

```order
prompt: Put the questions in the order an analyst asks them about a burst of failed sign-ins.
level: 1
Do the accounts being tried actually exist?
Is it names being guessed, or passwords?
Has any attempt from the same source succeeded?
```
