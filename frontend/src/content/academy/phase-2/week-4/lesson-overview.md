<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>Hundreds of sign-ins fail every week. How do you find the one attempt that actually got in?</p>
</div>

```predict
prompt: The Security log shows 200 failed sign-ins and one success from the same attacker. Which event matters most?
* The one success :: Failures mean the attacker is still outside. One success means they are in.
The 200 failures :: They show intent, but none of them gave the attacker anything.
why: Exploitation is the moment an attempt works. Analysts learn to read failures for their pattern and then hunt for the success that pattern was aiming at.
```

### Overview

Delivery put something in front of the firm. **Exploitation** is the moment it works. A person runs the attachment, a flaw is triggered, or a password turns out to be right. It is the first stage where the attacker gains something real on PurveX systems, which is why the language of a case changes here from "attempted" to "compromised".

For a Tier 1 analyst, most exploitation evidence is about credentials. Attackers who cannot get a person to open a file will try passwords instead, and Active Directory has a few weaknesses that let them crack passwords without anyone noticing. This week's evidence is all in your Security log already.

We will cover:

<ul>
<li>What exploitation looks like when a person, a flaw or a password is the way in</li>
<li>Password guessing, spraying and lockouts, and how each one reads in the log</li>
<li>Kerberoasting, an attack that turns one ordinary account into a service account's password</li>
</ul>

In the case, you will sort a night of failed sign-ins into what they were, find the one success that matters, and close a weakness that lets an attacker crack a service account's password offline.

```sort
prompt: Exploitation or not yet? Sort each event.
level: 2
Exploitation: A guessed password signs in successfully | A user runs a disguised attachment | A flaw in a public server lets code run
Not yet: Failed sign-ins against names that do not exist | An attachment caught by the gateway | A phishing email that nobody opened
```

### Where This Week Sits

Each stage below is one week of this phase. Select any stage to see what the attacker does there and how much of it ever reaches your logs.

```killchain
at: 3
```
