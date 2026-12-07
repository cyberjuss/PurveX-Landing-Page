```predict
prompt: Riley has two copies of an installer and the vendor lists a SHA-256. One copy's hash matches it exactly. Is that copy safe to run?
* It is the exact file the vendor published, which is not the same as safe :: A match proves the bytes arrived intact, not that the vendor's file was clean to begin with.
Yes, a matching hash means it is clean :: A correct hash only proves integrity. CCleaner, SolarWinds and 3CX all shipped malware with a valid hash.
No, a hash proves nothing here :: A match does prove the file was not altered on the way to you, which is worth a lot.
why: A hash proves a file reached you unchanged. Whether the original was trustworthy is a separate question.
```

### Hashing and Integrity

**The ticket:** Riley Kwan has two copies of a vendor installer, one from email and one from a download mirror. The vendor's site lists a SHA-256. "Which one is safe to run?"

A hash is a fixed-length fingerprint calculated from a file or text. Three properties make it useful:

<ul>
<li>The same input always gives the same hash</li>
<li>Changing one byte gives a completely different hash</li>
<li>It only runs one way, so nobody can rebuild the original from it</li>
</ul>

```
Harbor2026   17e80eed5cd387f397eb28c8ba59af346a8ec8c5569f83cbfebcd5e3df291a7b
Harbor2027   4ec765fd76caad15aec3c46f8c3dc0b9e77cd65b9e4c569677ed2b99d79a0d5b
```

One character apart, nothing in common. So a match means you have the exact bytes the vendor published, not a file that's probably right.

### Verify in three steps

1. **Take the reference hash from the vendor's own site,** never from the mirror that served the file.
2. **Hash your copy** with `Get-FileHash .\setup.exe` or CyberChef's SHA2 set to 256.
3. **Let the tool compare,** because eyes skip characters.

**If it doesn't match,** don't run it and don't delete it. Put both hashes in the ticket and escalate, since deleting destroys the evidence.

```order
prompt: Riley has two copies of the vendor installer. Put your checks in order.
level: 2
Get the SHA-256 from the vendor's own site, not the mirror
Run Get-FileHash on both copies
Let a command compare each hash to the vendor's, not your eyes
Run only the copy that matches, and escalate the other without deleting it
```

### What a hash cannot prove

A match proves the file reached you intact, not that it was clean to begin with. CCleaner in 2017, SolarWinds in 2020 and 3CX in 2023 all shipped malware from the vendor's own build, with a correct hash and a valid signature, because the malware was in before either was calculated.

**Two traps to know:**

- **The line break.** `echo` adds an invisible line break that gets hashed too, so `echo 'Harbor2026'` and `printf '%s' 'Harbor2026'` give different hashes. Hash the file itself, not text copied out of it.
- **Old algorithms.** MD5 and SHA-1 are broken for proving a file is untouched. Use SHA-256.

**Hash versus signature:** a hash says the file is intact, a signature says who published it. Check it under **Properties → Digital Signatures** or with `Get-AuthenticodeSignature`, and look for `Valid` with the publisher you expect.

In a SOC you'll see hashes everywhere, from Defender alerts that name files by SHA-256 to evidence you hash the moment you collect it.

```check
prompt: The vendor emails a new installer and puts its SHA-256 in the same email. The hash matches. Is the file verified?
level: 2
* No, because whoever could swap the file could swap the hash in that email too :: Get the reference from the vendor's own site or confirm it another way, and check the signature.
Yes, a matching SHA-256 proves the file is genuine :: A match only proves the file and the hash came from the same place.
Yes, as long as the email came from the vendor's domain :: Email can be spoofed or compromised, and both items arrived through it.
why: A reference only counts when it arrives through a different channel than the file.
```

<div class="pv-ref">
<p class="pv-ref__term">Hashing</p>
<dl>
<dt>Is</dt><dd>A one-way fingerprint of the exact bytes</dd><dt>Reversible</dt><dd>No · the same input always gives the same hash</dd><dt>Use</dt><dd>Check a file is unchanged · store passwords</dd><dt>Signal</dt><dd>Any difference in the hash means the data changed</dd></dl>
</div>
