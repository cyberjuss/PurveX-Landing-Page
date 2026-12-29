```predict
prompt: A file is called report.pdf. How does Windows decide what kind of file it is when you double-click it?
* By the extension at the end of the name :: Windows trusts the name. That is why attackers spend so much effort on the name.
By checking the file's real content first, and only trusting the extension if that is unclear :: Some security tools do inspect content, but the file-association mechanism that decides what opens when you double-click runs on the extension alone. Renaming malware.exe to report.pdf changes what Windows thinks it is, not what it contains.
why: The extension decides what opens a file, and the name is entirely in the attacker's control. The contents are harder to fake, and that is where an analyst looks.
```

### A File's Real Type
<!-- art: transform -->

A file's name is a label anyone can write. Its contents, though, nearly always start with a few fixed bytes that announce the format, because the programs that read each format expect them there. Analysts call these the file's **signature**, or its **magic bytes**, and reading them is the quickest way to find out what a file really is.

These are the signatures you will meet most often:

| Starts with (hex) | As text | Format |
| :---- | :---- | :---- |
| 4D 5A | MZ | A Windows program (.exe, .dll) |
| 25 50 44 46 | %PDF | A PDF document |
| 50 4B 03 04 | PK | A zip archive, which includes .docx and .xlsx |
| D0 CF 11 E0 | (not readable) | An older Office document (.doc, .xls) |
| 89 50 4E 47 | .PNG | A PNG image |

So a file named Q3_Summary.pdf that starts with MZ is a program pretending to be a document, whatever its icon shows. You read the first bytes with `Format-Hex` in PowerShell, which shows each byte as hex alongside the text it spells.

```match
prompt: Match each file's first bytes to what it really is.
level: 1
MZ = A Windows program
%PDF = A PDF document
PK = A zip archive or a modern Office file
D0 CF 11 E0 = An older Office document
```

### Hashes: A File's Fingerprint

Once you know what a file is, you want a way to recognize it again. A **hash** does that. You met hashing in Phase 1, Week 2. A hash function turns any file into a short fixed-length value, the same file always gives the same value, and changing a single byte gives a completely different one.

That makes a hash the standard way to share a sample without sharing the file. You can paste a SHA-256 hash into a threat intelligence service and see whether anyone else has met it, add it to a block list so every copy is stopped, or search the firm's machines for it.

- **SHA-256** is the one to use and share. MD5 and SHA-1 still appear in older reports, but both are broken for security use.
- **A match proves it is the same file.** No match proves nothing, because changing one byte changes the hash.
- **Hashes are cheap for an attacker to change**, so a hash catches reused copies, not new versions.

<div class="pv-ref">
<p class="pv-ref__term">Examining a file without running it</p>
<dl>
<dt>Real type</dt><dd><code>Format-Hex -Path file | Select-Object -First 1</code></dd>
<dt>Fingerprint</dt><dd><code>Get-FileHash -Path file -Algorithm SHA256</code></dd>
<dt>Size</dt><dd><code>(Get-Item -LiteralPath file).Length</code></dd>
<dt>Reputation</dt><dd>Search the hash on VirusTotal · never upload a client file</dd>
<dt>Never</dt><dd>Double-click it, open it in its "own" program, or email it around</dd>
</dl>
</div>

```check
prompt: Threat Intel shares the SHA-256 of a malicious attachment. You search the firm's file shares and find no match. What can you conclude?
level: 2
* That exact file is not on the shares, but a slightly changed copy could be :: A hash only matches an identical file. One changed byte gives a different hash.
The firm is safe from this attacker :: The attacker can change one byte and send a copy with a new hash.
The hash is wrong :: Nothing suggests that. No match simply means no identical copy.
why: Hashes are exact. They are excellent for finding copies of a known file and useless against a file that has been altered, which is why analysts pair them with other checks.
```

### Why Never Run It

It is tempting to open a suspicious file just to see what it does. On a work machine that is how an investigation becomes an incident. Analysts examine samples **statically**, reading their contents, hash and metadata without executing them, and leave running them to a sandbox built for the purpose.

In this phase, every sample planted in your lab is harmless by design, but the habits you practice on it are the ones you will use on real malware. So treat it exactly as you would treat the real thing.

```check
prompt: You need to know whether a suspicious .exe from the Wealth Management share is malicious. What do you do first?
level: 1
* Hash it and look the hash up, then read its contents without running it :: That tells you a great deal with no risk at all.
Run it on your own workstation and watch what happens :: That risks infecting your machine and every system it can reach.
Email it to a colleague for a second opinion :: That spreads the file to another mailbox and another machine.
why: Static analysis first, always. A hash lookup often answers the question outright, and nothing you do with Format-Hex or Get-FileHash can make the file run.
```
