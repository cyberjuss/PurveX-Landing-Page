```predict
prompt: A Finance analyst opens an attachment and Word starts PowerShell. Which detail makes that suspicious?
* Word has no normal reason to start PowerShell :: Office documents open, edit and save. A document that launches a command shell is doing something no invoice needs.
Any PowerShell activity on an ordinary user's machine, since employees rarely need it :: Plenty of normal software, from update scripts to macros a help desk uses, calls PowerShell too. What actually stands out here is that Word, a document editor, is the one starting it.
why: Exploitation often shows up as an ordinary program with an unusual parent. Analysts read the process chain, not just the process.
```

### From Delivery to Execution
<!-- art: bug -->

**Exploitation** means the attacker's input has finally done something on a PurveX system. There are three broad ways that happens, and each leaves a different kind of evidence:

| Way in | What happens | ATT&CK |
| :---- | :---- | :---- |
| A person runs it | Someone opens the attachment or the download, and its code runs as them | User Execution: Malicious File (T1204.002) |
| A flaw runs it | A bug in software, such as a document reader, runs the code without being asked | Exploitation for Client Execution (T1203) |
| A password works | A guessed, sprayed, cracked or stolen password signs in | Valid Accounts (T1078) |

The first two leave process evidence, because something new starts running. The third leaves sign-in evidence, because nothing runs at first, since the attacker simply signs in as somebody real. That third route is the hardest to see, since a successful sign-in with the right password looks exactly like the account's owner.

<aside class="lk-note is-key">
<p class="lk-note__tag">Carry this</p>
<p>On an execution alert the first question is not what ran, but what started it. A document editor launching a shell is the tell, and the parent process is where you find it.</p>
</aside>

### Reading the Process Chain

When a file runs, Sysmon records the new process with its **parent**. Normal software has predictable parents. A document opened by a person has Word or Acrobat as its process, started by Explorer. So when the process chain contains a step that no normal work would take, that step is often the exploitation itself.

These parent and child pairs deserve a second look:

- **An Office program starting a shell**, such as WINWORD.EXE starting powershell.exe or cmd.exe
- **A PDF reader starting anything that is not a PDF reader**
- **A program running from a user's Downloads or Temp folder** with a document's name
- **Explorer starting a file with a double extension**, such as Summary.pdf.exe

<aside class="lk-note is-warn">
<p class="lk-note__tag">Before you escalate</p>
<p>A trusted tool with an odd parent is a lead, not a verdict. Help desk scripts and software updaters light up these same pairs, so confirm the activity has no business reason before you call it an intrusion.</p>
</aside>

```check
prompt: Sysmon shows excel.exe started cmd.exe, which started powershell.exe with a long encoded command. Where in the kill chain is this?
level: 2
* Exploitation, the moment the attachment's code started running :: The spreadsheet has turned into a command shell. That is the payload executing.
Delivery, because it came by email :: Delivery ended when the file arrived. Code running is the next stage.
Reconnaissance :: Nothing here is about learning names or systems. Code is running.
why: A document that starts a shell has crossed from being delivered to being executed. That chain of parents is the evidence that Exploitation happened.
```

### Why Credentials Dominate

Firms like PurveX filter email hard and patch often, so attackers increasingly skip malware and go straight for passwords. A working password needs no exploit, triggers no antivirus and lets the attacker use the firm's own tools, which is called **living off the land**.

That changes where you look. Instead of hunting for a strange program, you hunt for a sign-in that does not fit:

- **The right password after many wrong ones**, from the same source
- **An account signing in from somewhere it never has**
- **A service account signing in interactively**, when it should only ever run its job
- **A sign-in at an hour the account's owner does not work**

Each of those is only a lead. Before you call a sign-in malicious, you check what is normal for that account, because many odd-looking sign-ins have an ordinary explanation written in the account's own record.

```check
prompt: A service account signs in at 2:00 AM. What do you check before escalating?
level: 2
* What the account is for, and whether its job runs at that time :: Many service accounts are built to run overnight. Its Description or the job's documentation often says so.
Nothing, 2:00 AM is always suspicious :: For a nightly job, 2:00 AM is exactly when it should run.
Whether the password is complex enough :: That matters for hardening, but it does not tell you whether this sign-in was legitimate.
why: An odd time is only odd compared with the account's normal. Checking the account's purpose first is what stops a Tier 1 analyst escalating the backup job every night.
```
