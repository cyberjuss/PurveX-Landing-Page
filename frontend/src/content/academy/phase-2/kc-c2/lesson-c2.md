### Command and Control
<!-- art: network -->

Command and Control, often shortened to C2, is the stage where the compromised system reaches back out to a server the attacker controls. That channel lets the attacker send more instructions. Installation gave them a foothold that survives a reboot or a password reset. Command and Control turns that foothold into something they can actually steer. MITRE ATT&CK tracks this as its own tactic, [Command and Control (TA0011)](https://attack.mitre.org/tactics/TA0011/), covering the many ways a compromised host can talk back to an attacker, from a direct connection to traffic disguised as ordinary web browsing.

This is also the stage where Disable Windows Event Logging ([T1562.002](https://attack.mitre.org/techniques/T1562/002/)) tends to turn up. Once an attacker reaches this stage, they have every reason to blind the SOC, because every stage that follows works better unseen. Windows controls what gets logged through audit subcategories, settings like "Logon" or "Process Creation" that decide whether events such as 4624 and 4625 get written at all. Turn one of those subcategories off, and the events it would have generated simply stop appearing, not because nothing happened, but because nothing was recorded. The one thing that does get recorded is the change itself: event 4719, "System audit policy was changed," which exists specifically to catch an attacker (or an administrator) doing exactly this.

The beacon side of this stage has a real limit worth being honest about. A process-creation log can show you that a process attempted an outbound connection to a specific address and port, repeatedly, on a schedule that doesn't look like a person clicking anything. What it usually can't show you, without deeper network telemetry, is whether that destination actually responded and a session was ever established. An attempt and a completed channel are different findings, and claiming the stronger one without the evidence to back it is exactly the kind of overreach an investigation should avoid.

Your advantage as a defender comes mostly from what the network can see. Outbound connections to new or unusual destinations are one of the few signals a C2 channel can't fully hide, even disguised as ordinary traffic. The next stage, Actions on Objectives, is the one most likely to get noticed once an attacker finally does something with the access this stage gave them.

<div class="pv-ref">
<p class="pv-ref__term">Command and Control</p>
<dl>
<dt>Is</dt><dd>Calling home for orders, often paired with blinding the SOC</dd><dt>Here</dt><dd>A beacon to an external address, disabled audit logging</dd><dt>Catch</dt><dd>4719 for the logging change, outbound traffic a DC has no reason to make</dd><dt>Limit</dt><dd>An attempt is not proof of a completed session</dd></dl>
</div>
