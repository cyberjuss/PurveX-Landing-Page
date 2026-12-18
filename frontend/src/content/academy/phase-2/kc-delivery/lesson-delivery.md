### Delivery
<!-- art: mail -->

Delivery is the stage where the weapon reaches the target. Most often it arrives as a phishing email, a malicious link, or a compromised website. Everything before this happened out of view, on the attacker's own systems during Weaponization, so Delivery is usually a defender's first real chance to see the attack at all. In MITRE ATT&CK, this ground is covered by the [Initial Access (TA0001)](https://attack.mitre.org/tactics/TA0001/) tactic. Its best-known technique is [Phishing (T1566)](https://attack.mitre.org/techniques/T1566/), and a targeted version aimed at one specific person or organization is [Spearphishing Attachment (T1566.001)](https://attack.mitre.org/techniques/T1566/001/). Phishing targets a person rather than a system, because a person's judgment is usually easier to exploit than a patched server's code.

One of the oldest tricks in a phishing attachment is the double extension, [T1036.007](https://attack.mitre.org/techniques/T1036/007/). A file named `Invoice_Overdue.pdf.exe` has `.exe` as its real, executable extension, but Windows Explorer hides known file-type extensions by default, so most people only ever see `Invoice_Overdue.pdf`, a file that looks exactly like a harmless document. The trick doesn't exploit a flaw in Windows. It exploits a default setting that was built for convenience, not security, and a reader who never thinks to check the file's true type underneath.

A SOC sees this stage in two ways. The first is email security tooling, a mail gateway that can flag or quarantine a suspicious message based on the sender, the attachment's hash, or patterns in the message itself, often before any human ever sees it. The second is the people who receive whatever gets through. A user reporting a suspicious email counts as a real detection, not an inconvenience, because it's sometimes the only alert this stage ever generates. An employee who forwards a phishing attempt instead of opening it may be catching an intrusion at the one stage where stopping it costs nothing more than deleting a message.

Delivery succeeding doesn't mean the intrusion has succeeded. An attachment sitting unopened in an inbox hasn't run anything, hasn't touched a weakness, and hasn't given the attacker a foothold. That's Exploitation, and it's a separate stage with its own evidence, covered next week. Confirm which side of that line an alert actually sits on before you escalate it as if the worse one had already happened.

<div class="pv-ref">
<p class="pv-ref__term">Delivery</p>
<dl>
<dt>Is</dt><dd>Getting the payload in, nothing executed yet</dd><dt>Here</dt><dd>A phishing attachment, often a double extension (T1036.007)</dd><dt>Catch</dt><dd>The mail gateway, a file hash in a reputation lookup, a user who reports it</dd><dt>Not yet</dt><dd>Exploitation, which needs the attachment actually opened and run</dd></dl>
</div>
