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

Last week you took apart a weapon the mail gateway caught. Delivery is the stage where that weapon is sent, and it is the first stage that has to cross into the firm's own systems. That makes it the most heavily defended stage of all, because stopping an attack here means nothing ever runs.

Delivery is also where the attacker's research pays off. The names they collected become a convincing sender, a plausible subject and a file named like real work. So a large part of this week is learning to read past the parts the attacker controls, such as the display name, the file name and the icon, to the parts they find hard to fake.

We will cover:

<ul>
<li>The ways a payload reaches a target, and which ones a firm like PurveX sees most</li>
<li>How to read an email's headers for where it really came from</li>
<li>How attachments are disguised, and what Windows does and does not warn about</li>
</ul>

The case puts you back on the rebalance summary from last week. This time the question is not what it is, but how it arrived, when, and what the firm needs to change so the next one never lands.

By the end of the week, every suspicious delivery should answer four questions for you:

<ul>
<li>Who sent it, really?</li>
<li>When did it land, and where?</li>
<li>Is there more than one copy?</li>
<li>What would have stopped it?</li>
</ul>

```order
prompt: Put the steps for handling a reported suspicious email in a sensible order.
level: 2
Leave the message and attachment where they are
Read the headers for the real sender
Find every other mailbox or share that received a copy
Block what made it through, then tell the people it reached
```
