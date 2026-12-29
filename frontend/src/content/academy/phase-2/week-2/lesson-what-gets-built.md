```predict
prompt: An attacker sends an Office document that runs code when it is opened. What is the document itself, in kill chain terms?
* The delivery vehicle that carries the payload :: The document is the wrapper. The code it runs is the payload, and the trick that runs it may be an exploit.
The malware itself :: The document usually carries or fetches the malware. It is the way in, not the thing that stays.
why: Weaponization pairs a way to run code with the code to run. Keeping those parts separate is how you work out what each piece of evidence actually is.
```

### What Gets Built
<!-- art: bug -->

A weapon, in kill chain terms, is usually two things fastened together. The first is a way to get code running on the target, either by exploiting a flaw in software or by persuading a person to run it. The second is the **payload**, the code that actually does the attacker's work once it is running.

Here are the parts you will hear analysts name:

| Part | What it is | Example |
| :---- | :---- | :---- |
| Lure | The thing that makes a person act | A file called Q3_Rebalance_Summary that looks like routine work |
| Exploit | Code that abuses a software flaw to run without asking | A document that triggers a bug in an old Office component |
| Payload | The code that runs once the attacker is in | A small program that connects back for instructions |
| Dropper or loader | A first-stage program that fetches or unpacks the real payload | A script that downloads the main malware after it runs |

Not every attack needs an exploit. Many of the most successful ones simply persuade someone to double-click, which is why the lure matters as much as the code.

```match
prompt: Match each part of a weapon to what it does.
level: 1
Lure = Persuades a person to open or run something
Exploit = Abuses a software flaw so code runs without permission
Payload = Does the attacker's work once it is running
Loader = Fetches or unpacks the real payload after it runs
```

### Building or Buying

Attackers do not always write their own tools. ATT&CK files this preparation under **Resource Development**, a tactic that sits before the attack starts, and it splits the work into building and buying:

- **Develop Capabilities (T1587)** is writing your own malware or exploits.
- **Obtain Capabilities (T1588)** is buying, stealing or downloading them. Its sub-techniques include malware (T1588.001), tools (T1588.002) and exploits (T1588.005).
- **Stage Capabilities (T1608)** is putting the finished weapon somewhere it can be fetched, such as a hosting account.

The difference matters to you because bought tools are reused. A loader sold to many criminal groups turns up again and again, so a hash or a behavior you learn to recognize from one attack often catches the next one, even from a different group.

### What Changed in the Last Few Years

Weaponization follows the defenses. For years the favorite lure was an Office document with a macro, a small program inside the file. In 2022, Microsoft began blocking macros by default in files that came from the internet, and attackers moved on to file types that were not covered:

- **Disk images** (.iso, .img), which some older versions of Windows opened without the warning that internet files carry
- **Shortcut files** (.lnk) that quietly run a command when clicked
- **Archives** (.zip) holding a script or program with a harmless-looking name
- **OneNote files** with an embedded script behind a fake "click to view" button

For a defender the lesson is that **the file type in an email is itself evidence**. An invoice that arrives as a shortcut or a disk image has no business reason to be one.

```check
prompt: An email to Finance carries invoice_0923.iso. Why is the file type itself a warning sign?
level: 2
* A real invoice has no reason to be a disk image, and disk images have been used to dodge macro and internet-file protections :: The format was chosen for the attacker's benefit, not the reader's.
Disk images are always viruses :: Disk images are normal for installing software. The mismatch with an invoice is what is suspicious.
Finance does not use computers that can open .iso files :: Windows opens them by default, which is exactly why attackers used them.
why: Attackers choose file types that slip past the current defenses. When the type does not fit the story, treat that as part of the evidence.
```
