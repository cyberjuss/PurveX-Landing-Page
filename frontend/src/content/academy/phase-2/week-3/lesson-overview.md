<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>A payload has reached the firm. How did it get here, who did it reach, and did anyone open it?</p>
</div>

```predict
prompt: Of all seven kill chain stages, at which one does a typical firm have the most defensive tools pointed?
* Delivery :: Mail filters, web proxies, attachment rules and user training all sit at the point where something tries to come in.
Actions on Objectives :: By then the attacker is deep inside. Most controls aim to stop them long before.
why: Delivery is the first stage that has to cross the firm's own boundary, so it is where the most controls are placed, and where an attack is cheapest to stop.
```

### Overview

Last week you took apart a weapon the mail gateway caught. **Delivery** is the stage where that weapon is sent, and it is the first stage that has to cross into the firm's own systems. That makes it the most heavily defended stage of all, because stopping an attack here means nothing ever runs.

Delivery is also where the attacker's research pays off. The names they collected become a convincing sender, a plausible subject and a file named like real work. So a large part of this week is learning to read past the parts the attacker controls, such as the display name, the file name and the icon, to the parts they find hard to fake.

We will cover:

<ul>
<li>The ways a payload reaches a target, and which ones a firm like PurveX sees most</li>
<li>How to read an email's headers for where it really came from</li>
<li>How attachments are disguised, and what Windows does and does not warn about</li>
</ul>

In the case, you will go back to the rebalance summary from Week 2. This time the question is not what it is, but who sent it, when it landed, whether there is more than one copy, and what the firm needs to change so the next one never lands.

```sort
prompt: Does it stop delivery? Sort each control.
level: 2
Stops delivery: A mail filter that enforces DMARC | A rule that blocks .exe attachments | Staff who report lookalike senders
Too late for delivery: Disabling an account after a bad sign-in | Removing an attacker's scheduled task | Blocking a beacon's outbound connection
```

### Where This Week Sits

Each stage below is one week of this phase. Select any stage to see what the attacker does there and how much of it ever reaches your logs.

```killchain
at: 2
```
