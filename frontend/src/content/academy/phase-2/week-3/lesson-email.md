```predict
prompt: An email shows "From: PurveX Operations" in the inbox. How much does that name tell you about who sent it?
* Almost nothing, because the sender can type any display name they like :: The display name is free text. The address and the headers behind it are what you check.
It proves it came from the Operations team :: Anyone can set their display name to "PurveX Operations".
why: Everything a reader sees first, the name, the subject and the signature, is chosen by the sender. The headers record what actually happened on the way in.
```

### Reading a Phishing Email
<!-- art: ticket -->

Every email carries a block of **headers** that most mail programs hide. They record the message's journey, which servers handled it, which domain it claims to be from, and whether that claim survived checking. In Outlook you can see them under File, then Properties, in the Internet headers box. Reading them is the core skill of email triage.

These are the headers worth reading first:

| Header | What it shows |
| :---- | :---- |
| From | The address the reader sees, which the sender controls |
| Reply-To | Where a reply will actually go, often different in phishing |
| Return-Path | The envelope sender, where bounces go, which is close to the real origin |
| Received | One line per server that handled the message, newest at the top |
| Authentication-Results | Whether SPF, DKIM and DMARC passed or failed |

Read the Received lines from the bottom up, because each server adds its line on top. The bottom one is closest to where the message started.

### SPF, DKIM and DMARC

Three checks decide whether a message really came from the domain it claims. Each one tests something different, and phishing often passes one while failing another:

- **SPF** checks whether the server that sent the message is allowed to send for the domain in the Return-Path. It says nothing about the From address the reader sees.
- **DKIM** checks a digital signature added by the sending domain, proving the message was not changed on the way and that the signing domain really sent it.
- **DMARC** ties those results to the visible From address. It passes only if SPF or DKIM passed for a domain that matches the From domain.

That last point is why DMARC matters most to a reader. An attacker can pass SPF easily with their own domain, but if the From line says purvexfinancial.com and the message was really sent by another domain, DMARC fails.

<div class="pv-ref">
<p class="pv-ref__term">Email authentication</p>
<dl>
<dt>SPF</dt><dd>Is this server allowed to send for the Return-Path domain?</dd>
<dt>DKIM</dt><dd>Is the message signed by the domain it claims, and unchanged?</dd>
<dt>DMARC</dt><dd>Does a passing check line up with the From address the reader sees?</dd>
<dt>Read in</dt><dd>The Authentication-Results header</dd>
</dl>
</div>

```match
prompt: Match each check to the question it answers.
level: 2
SPF = Is this server allowed to send for the envelope sender's domain?
DKIM = Is the message signed by its domain and unchanged?
DMARC = Does a passing check match the From address the reader sees?
```

### Look-Alike Domains

The easiest way to pass every check is to own the domain you send from, so attackers register domains that look like the target's. Readers glance at a domain rather than reading it letter by letter, and attackers rely on that:

- **Swapped letters**, such as purvexfinanciai.com with an i where the l should be
- **Added words**, such as purvexfinancial-secure.com
- **Different endings**, such as purvexfinancial.co instead of .com
- **Letter pairs that look like one letter**, such as rn for m

A look-alike domain can pass SPF, DKIM and even DMARC, because the checks are run against the look-alike, which the attacker controls. So passing authentication proves the message came from the domain it names. **It does not prove that domain is the one you think it is.**

```check
prompt: A message from billing@purvex-financial.co passes SPF, DKIM and DMARC. What does that prove?
level: 3
* That purvex-financial.co really sent it, which is not the firm's domain :: Authentication proves the sender owns the domain. It cannot tell you the domain is a look-alike.
That it is a genuine PurveX message :: The domain has a dash and ends in .co. Passing checks only proves the look-alike is real.
That it is safe to open the attachment :: Authentication says nothing about what the attachment is.
why: Authentication checks a claim. A look-alike domain makes a true claim about a domain you were never meant to trust, so you still have to read the domain itself.
```
