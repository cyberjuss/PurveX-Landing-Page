<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>Weaponization happens on the attacker's own machines. How can a defender learn anything useful about it?</p>
</div>

```predict
prompt: The attacker builds their payload on their own laptop, weeks before sending it. When does a SOC usually first get to study it?
* When a copy is caught or reported, or when someone else publishes it :: A SOC rarely watches it being built. The study starts once a sample reaches you, or once another victim's analysis is shared.
Once the attacker tests the payload against a copy of the firm's own antivirus product :: Attackers do sometimes buy the same security product to test against. But testing a copy on their own machine still never reaches a single sensor or log on the firm's actual network.
why: Weaponization leaves no trace on your network. What you get instead is the finished product, a sample, a hash, or a report from someone who has already met it.
```

### Overview

Last week the attacker learned who works at PurveX and which names are real. **Weaponization** is what they do with that research. They build the thing they intend to send. That might be a document that runs code when it is opened, a program dressed up as a PDF, or an exploit for a flaw in software the firm uses.

All of it happens on the attacker's side, so there is nothing for your logs to catch while it is being built. A finished weapon can still be studied, and that is where the work starts. When the mail gateway catches a suspicious attachment, or another firm publishes what hit them, an analyst can work out what it is, fingerprint it, and make sure the next copy is recognized on arrival.

We will cover:

<ul>
<li>What attackers build, and how the parts fit together</li>
<li>How to tell what a file really is, whatever its name says</li>
<li>How to read a vulnerability's severity and whether it is being used in real attacks</li>
</ul>

In the case, Threat Intel hands you an attachment the mail gateway caught on its way to Wealth Management. The work is to examine it in your lab without ever running it, and turn what you find into something the firm can block.

```sort
prompt: Can the SOC study it? Sort each part of weaponization.
level: 1
Can be studied: A caught attachment's first bytes | A sample's SHA-256 hash | Another firm's published analysis of the same lure
Never seen: The attacker writing the payload | The attacker testing it against antivirus | The attacker choosing which exploit to buy
```

### Where This Week Sits

Each stage below is one week of this phase. Select any stage to see what the attacker does there and how much of it ever reaches your logs.

```killchain
at: 1
```
