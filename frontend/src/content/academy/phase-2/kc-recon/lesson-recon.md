### Reconnaissance
<!-- art: scan -->

Reconnaissance is the stage where an attacker researches a target before touching it. MITRE ATT&CK tracks the external version as its own tactic, [Reconnaissance (TA0043)](https://attack.mitre.org/tactics/TA0043/): collecting employee names from a company website, scanning which ports a network exposes to the internet, reading a job posting for the tools an IT team runs. None of that touches a system you monitor, which is why a defender almost never sees it happen. The only trace it sometimes leaves is a footprint after the fact, like the account-name guessing you read as a 4625 with code 0xC0000064 back in Week 1: not a scan itself, just the shape it left behind once it reached your domain controller.

There's a second kind of reconnaissance this week actually covers, and it happens once an attacker already has some foothold, even a weak one. ATT&CK files this under [Discovery (TA0007)](https://attack.mitre.org/tactics/TA0007/), and it's the attacker mapping the domain from the inside: who the administrators are, what other machines exist, which trusts the domain has, what security software is running. Discovery sits logically between Exploitation and Installation in the kill chain, but the commands themselves look exactly like the ones your own IT team runs constantly. `whoami /all`, `net user`, `net group "Domain Admins" /domain`, `nltest /domain_trusts`: every one of them is a legitimate administrative tool with a legitimate reason to exist on a domain controller.

That overlap is the whole challenge of catching this stage. A detection can't fire on the command alone, because the command is innocent most of the time it runs. What it can fire on is context: which account ran it, whether that account has any business reason to, how many of these commands ran in how short a window, and what happened immediately before them. An account from Finance running six domain-enumeration commands in ninety seconds, with no sign-in event explaining how it got onto the domain controller in the first place, is a different story than the same commands run by IT Support on a Tuesday morning.

One more limit is worth naming before you start the investigations. A Sysmon process-creation event proves a command ran and records the account that ran it, but it does not record what that command returned. `net group "Domain Admins" /domain` and `net group "Finance" /domain` look almost identical in a process-creation log, by image name and by the shape of the command line, even though one just handed an attacker your most valuable list of accounts and the other told them who's in a low-value group. The log proves the question was asked. It doesn't prove what answer came back.

<div class="pv-ref">
<p class="pv-ref__term">Reconnaissance</p>
<dl>
<dt>External, pre-contact</dt><dd>TA0043, almost never visible to a SOC</dd><dt>Internal, post-foothold</dt><dd>TA0007 Discovery, visible as native commands you already have</dd><dt>Catch</dt><dd>Context: who ran it, how many, how fast, what came before</dd><dt>Can't catch</dt><dd>What the command's output actually told them</dd></dl>
</div>
