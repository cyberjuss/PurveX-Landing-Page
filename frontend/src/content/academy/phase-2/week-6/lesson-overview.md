<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>Something inside the network keeps calling out. How do you prove it, and how do you cut the line without losing what it can tell you?</p>
</div>

```predict
prompt: An attacker has a task on a server that runs every 15 minutes. How do they give it new instructions?
* The task reaches out to a server the attacker controls and asks :: Firewalls usually let traffic out more freely than in, so implants call home rather than wait to be called.
The attacker connects in to the server whenever they want :: Inbound connections from the internet are usually blocked. Calling out gets past that.
why: Command and Control is the channel an attacker uses to steer what they installed. Because it has to cross the network edge, it is also one of the best places to catch them.
```

### Overview

Installation left something behind that runs by itself. On its own, that is not much use to an attacker. They need to tell it what to do and get results back. **Command and Control (C2)** is that channel, and it nearly always works the same way. The **implant** calls out from inside to a server the attacker controls, because outbound traffic is far less restricted than inbound.

For a defender, that is good news. Every check-in crosses the network edge, often on a regular rhythm, to an address the firm has no business talking to. Those are three things you can see, and C2 is the stage where many intrusions are first caught.

We will cover:

<ul>
<li>How implants phone home, and the ports and protocols they hide in</li>
<li>Beaconing, the regular rhythm of check-ins, and how to measure it</li>
<li>Cutting the line with a scoped firewall block, and why the order of steps matters</li>
</ul>

In the case, you will trace last week's task to its destination, find the firewall rule that lets it out, and replace that rule with a block that ends the channel.

```sort
prompt: C2 evidence or not? Sort each finding.
level: 2
C2 evidence: A connection to the same outside address every 15 minutes | An outbound allow rule for one unknown address and port | PowerShell started by a task, connecting to the internet
Not C2: A user browsing a news site | Windows Update contacting Microsoft | A failed sign-in from inside the network
```

### Where This Week Sits

Each stage below is one week of this phase. Select any stage to see what the attacker does there and how much of it ever reaches your logs.

```killchain
at: 5
```
