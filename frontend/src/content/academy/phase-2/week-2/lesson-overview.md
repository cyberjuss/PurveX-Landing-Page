<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>Weaponization happens on the attacker's own machines. How can a defender learn anything useful about it?</p>
</div>

```predict
prompt: The attacker builds their payload on their own laptop, weeks before sending it. When does a SOC usually first get to study it?
* When a copy is caught or reported, or when someone else publishes it :: You rarely watch it being built. You study it once a sample reaches you, or once another victim's analysis is shared.
While it is being built, through the firm's logs :: Nothing the attacker builds at home ever touches the firm's logs.
why: Weaponization leaves no trace on your network. What you get instead is the finished product: a sample, a hash, or a report from someone who has already met it.
```

### Overview

Last week the attacker learned who works at PurveX and which names are real. Weaponization is what they do with that research: they build the thing they intend to send. That might be a document that runs code when it is opened, a program dressed up as a PDF, or an exploit for a flaw in software the firm uses.

All of it happens on the attacker's side, so there is nothing for your logs to catch while it is being built. That does not leave you powerless, though, because a finished weapon can be studied. When the mail gateway catches a suspicious attachment, or another firm publishes what hit them, an analyst can work out what it is, fingerprint it, and make sure the next copy is recognised on arrival.

This week covers:

<ul>
<li>What attackers build, and how the parts fit together</li>
<li>How to tell what a file really is, whatever its name says</li>
<li>How to read a vulnerability's severity and whether it is being used in real attacks</li>
</ul>

In the case, Threat Intel hands you an attachment the mail gateway caught on its way to Wealth Management. You will examine it in your lab without ever running it, and turn what you find into something the firm can block.

```check
prompt: Which of these can a SOC do about the weaponization stage?
level: 1
* Study a caught sample and block anything that matches it :: The attacker's build is invisible, but the result can be fingerprinted and recognised next time.
Watch the attacker build it in the firm's logs :: The build happens on the attacker's machines, which the firm never sees.
why: You work on the output of weaponization, not the process. That is still worth a lot, because the same weapon is usually sent more than once.
```
