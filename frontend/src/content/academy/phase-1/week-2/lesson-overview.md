<div class="academy-question">
<span class="academy-question__tag">Essential Question</span>
<p>How do you trust a file or a password when you cannot see inside it?</p>
</div>

```predict
prompt: You find `password: SGFyYm9yMjAyNg==` in a vendor script. A colleague says "it's scrambled, so it's safe." Are they right?
* No, scrambled does not mean protected :: How exposed it is depends on whether it was encoded, encrypted or hashed, and this one anybody can undo in a single step.
Yes, nobody can read that :: Some scrambling, like this Base64, needs no key at all to reverse.
why: This week is about telling the three apart. The question is never what a value looks like, it is what someone could do with a copy of it.
```

### Overview

A lot of the data you'll handle on the desk arrives looking unreadable:

<ul>
<li>A string in a config file</li>
<li>A column of leaked passwords</li>
<li>A long value printed next to a download link</li>
</ul>

The natural instinct is to call all of it "encrypted" and move on. That instinct causes real damage, because there are three different ways to scramble data, and each one offers a very different guarantee.

- **Encryption** keeps data private, reversible only by whoever holds the key.
- **Hashing** proves data was not changed, and cannot be reversed by anybody at all.
- **Encoding** is a format change anybody can undo in one step, so it guarantees nothing.

Because of those differences, the question you'll face on the job is never what a value looks like. It's what somebody could do with that value if they had a copy of it.

| Method | Can you get the original back? |
|---|---|
| Encoding | Yes, and anyone can |
| Encryption | Yes, but only with the key |
| Hashing | No, and nobody can |

```connect
prompt: Connect each method to what it does.
level: 1
Encryption = Keeps data private. Whoever holds the key can reverse it.
Hashing = Proves data was not changed. Nobody can reverse it.
Encoding = A format change anybody can undo in one step. It guarantees nothing.
```

### Why It Matters

Mixing these up has a real, documented cost. In 2012:

<ul>
<li>About 6.5 million LinkedIn password hashes leaked</li>
<li>They'd been stored without a salt, so identical passwords had identical hashes</li>
<li>Attackers went after the whole set at once instead of one account at a time, and more than 60% were cracked within about a week</li>
</ul>

The same ideas work in your favor, too. In 2023, analysts tracked a poisoned 3CX installer across many organizations by sharing a single hash of the malicious file, which let any team check its own copies in seconds.
