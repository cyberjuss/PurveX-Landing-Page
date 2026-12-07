```predict
prompt: A storm cuts the power to PurveX's server room overnight. Nobody meant any harm. Does the storm count as a threat?
* Yes :: A threat is anything that could take advantage of a weakness or cause harm, whether or not it means to.
No, because a threat has to be a person who chooses to attack :: The list is wider than most people expect. Natural disasters sit on it next to criminal groups.
why: Intent doesn't matter. You can't stop a storm any more than a criminal group, which is why your effort goes into the weakness and the damage.
```

### Threats

If a vulnerability is the weakness, a threat is something or someone that could take advantage of it. That includes:

- attackers
- malware
- insiders
- natural disasters
- nation-state groups

As that list shows, the category is wider than most people expect, because intent doesn't matter. A flood that knocks out a data center is a threat in the same sense as a criminal group, even though only one of them meant to be there.

What matters most about that list is how little of it you control. You can't patch a criminal group out of existence or switch off a storm. What you can control is:

- **the weakness they would have to use**
- **the damage they could do if they succeeded**

That's why threats and weaknesses only make sense together. The same threat gets very different results against a well-patched system than against a neglected one, and the thing that changes the outcome is the weakness, so that's where your effort pays off.

It also helps to know which threats are realistic for your own organization. A regional accounting firm and a defense contractor face genuinely different attackers, and if you planned every organization's defenses as though a nation-state group were about to show up, you'd spend effort that belongs elsewhere.

```sort
prompt: Weakness or actor? Sort what the risk review turned up.
level: 2
Vulnerability: The VPN has no MFA | An intern's account is still enabled after they left | Port 23 is open on the domain controller
Threat: A criminal group spraying common passwords | An unhappy employee with admin rights | Ransomware arriving in a phishing email | A flood at the data center
```

<div class="pv-ref">
<p class="pv-ref__term">Threat</p>
<dl>
<dt>Is</dt><dd>Something or someone that could use a weakness</dd><dt>Example</dt><dd>A curious colleague, or an attacker with a stolen account</dd><dt>Pair with</dt><dd>The vulnerability it would exploit</dd><dt>Note</dt><dd>A file or format cannot act on its own, so it is not a threat</dd></dl>
</div>
