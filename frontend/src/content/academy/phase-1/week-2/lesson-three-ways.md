```predict
prompt: A value in a file looks like unreadable gibberish. Does that alone tell you it is encrypted?
* No, unreadable says nothing about which method made it :: Encoding, encryption and hashing all produce unreadable output. What differs is who can reverse it.
Yes, gibberish means encryption :: Base64 and a hash look just as unreadable, and neither one is encryption.
why: All three scramble data. The only question that separates them is who can turn it back: anyone, only a key holder, or nobody at all.
```

### Encoding vs Encryption vs Hashing

**The ticket:** Jordan Ellis finds this in a vendor script: `password: SGFyYm9yMjAyNg==`. "It's scrambled, so it's encrypted, right?"

All three methods produce output a person can't read. What separates them has nothing to do with how scrambled the result looks. It comes down to one question: who can reverse it?

- **Encoding** can be undone by anybody.
- **Encryption** can be undone only by somebody holding the key.
- **Hashing** cannot be undone by anybody, under any circumstances.

<div style="margin:1rem 0;">
<div style="display:grid;grid-template-columns:110px 1fr;align-items:center;gap:0.75rem;padding:0.55rem 0;border-bottom:1px solid var(--rd-line, rgba(127,127,127,0.2));">
<span style="font-weight:700;color:var(--rd-warn, #d97706);">Encoding</span>
<span><span style="font-family:var(--font-mono, ui-monospace, monospace);color:var(--rd-warn, #d97706);">data ⇄ data</span><br><span style="font-size:0.8em;color:var(--rd-ink-3, #94a3b8);">Anyone can turn it back · no key needed</span></span>
</div>
<div style="display:grid;grid-template-columns:110px 1fr;align-items:center;gap:0.75rem;padding:0.55rem 0;border-bottom:1px solid var(--rd-line, rgba(127,127,127,0.2));">
<span style="font-weight:700;color:var(--rd-accent);">Encryption</span>
<span><span style="font-family:var(--font-mono, ui-monospace, monospace);color:var(--rd-accent);">data ⇄ 🔑 ⇄ data</span><br><span style="font-size:0.8em;color:var(--rd-ink-3, #94a3b8);">Only someone holding the key can turn it back</span></span>
</div>
<div style="display:grid;grid-template-columns:110px 1fr;align-items:center;gap:0.75rem;padding:0.55rem 0;border-bottom:1px solid var(--rd-line, rgba(127,127,127,0.2));">
<span style="font-weight:700;color:var(--rd-good, #16a34a);">Hashing</span>
<span><span style="font-family:var(--font-mono, ui-monospace, monospace);color:var(--rd-good, #16a34a);">data → fingerprint</span><br><span style="font-size:0.8em;color:var(--rd-ink-3, #94a3b8);">Nobody can turn it back · it only goes one way</span></span>
</div>
</div>

Jordan's question matters because the answer changes what happens next:

<ul>
<li><strong>If it's encrypted</strong>, how exposed the password is depends on whether the key leaked too</li>
<li><strong>If it's only encoded</strong>, anyone who has read that script already knows the password</li>
</ul>

### How to tell them apart

| | Looks like | Get it back? |
|---|---|---|
| **Base64 encoding** | Letters, digits, `+` `/`, often ends in `=` | Anyone, in one step |
| **Encryption** | Random characters that grow with the input | Only with the key |
| **Hash** | Always the same length: SHA-256 is 64 characters | Never |

Using that table, you can see that Jordan's line is Base64. The letters, the digits and the trailing `=` are its signature. CyberChef's **From Base64** turns it into `Harbor2026` in a single click, with no key involved at all. So the answer to Jordan is no, it was never encrypted. Two things follow:

<ul>
<li>Treat the password as exposed and change it</li>
<li>Fix the script so the next person doesn't inherit the same assumption</li>
</ul>

### Decode Base64 without CyberChef

```
printf '%s' 'SGFyYm9yMjAyNg==' | base64 -d
[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('SGFyYm9yMjAyNg=='))
```

The first command works on Linux or a Mac, and the second does the same thing in PowerShell.

### Attackers encode commands

Attackers know about Base64 too, and they use it to hide commands:

<ul>
<li>PowerShell runs Base64 text given after <code>-EncodedCommand</code>, often shortened to <code>-enc</code></li>
<li>When an analyst sees <code>powershell -enc</code> followed by a long string, they decode it before deciding anything</li>
<li>The text inside is UTF-16, so in CyberChef you add <strong>Decode text</strong> set to UTF-16LE after From Base64</li>
</ul>

With that step added, `RwBlAHQALQBEAGEAdABlAA==` decodes to `Get-Date`.

### Good encryption changes every time

Good encryption mixes in a random value each time, so encrypting the same thing twice with the same key gives two different results. If you ever see two identical encrypted values, treat that as a warning sign about how the encryption was built.

```sort
prompt: You found these in PurveX files. Encoding, encryption or hashing?
level: 2
Encoding: password: SGFyYm9yMjAyNg== in a vendor script | A config value ending in == that decodes in one click
Encryption: A note that only opens with the passphrase Tide-Lamp-42 | Sam's BitLocker drive
Hashing: A 64-character value printed next to a download link | $6$N4tQ2x$YkiZ5p… in a password table
```

### Check yourself

Here's a situation to think through before moving on. A log shows `powershell.exe -enc` followed by 400 characters of Base64 on a Finance laptop at 2:14 in the morning. Is that command really hidden from you? And what's the first thing you'd do?

<details class="lk-answer">
<summary>Compare your answer</summary>

It isn't hidden at all, because Base64 is encoding, and anyone can reverse it. Work it in this order:

<ul>
<li>Decode it with From Base64, then Decode text set to UTF-16LE, so you can read exactly what it runs</li>
<li>Look at who ran it, and whether anything like it is normal for that laptop</li>
<li>If the decoded command downloads something or connects out, escalate and isolate the machine</li>
</ul>

</details>

<div class="pv-ref">
<p class="pv-ref__term">Encoding vs encryption vs hashing</p>
<dl>
<dt>Encoding</dt><dd>Reversible with no key (Base64, hex) · for transport, not secrecy</dd>
<dt>Encryption</dt><dd>Reversible only with the key · for keeping data secret</dd>
<dt>Hashing</dt><dd>One-way, cannot be reversed · for checking integrity or storing passwords</dd>
<dt>Tell them apart</dt><dd>Needs a key to undo? encryption. No key but reversible? encoding. Cannot be undone? a hash</dd>
</dl>
</div>
