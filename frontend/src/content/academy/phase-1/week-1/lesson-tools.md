### Tools You'll Use

This week's challenge has you working on your own domain controller in an admin PowerShell window, using these commands.

| Command | What it does |
| :---- | :---- |
| `Get-NetFirewallRule` | Lists firewall rules, with their name and whether they're on |
| `Get-NetFirewallPortFilter` | Shows which port a rule covers when you pipe a rule into it |
| `Disable-NetFirewallRule` | Turns a rule off without deleting it, so you can turn it back on |
| `Move-Item` / `Copy-Item` | Moves or copies a file to where it belongs |
| `Get-FileHash` | Gives you a file's fingerprint, so you can tell whether two copies match |

`Get-FileHash` is a preview of next week, where you'll learn what a hash really is. For now, it's enough to know that two files with the same hash have the same contents.

**Try it:** run this on your domain controller and read through the rules it returns.

```
Get-NetFirewallRule -DisplayName "PurveX*" | Select-Object DisplayName, Action, Enabled
```

<details class="lk-answer">
<summary>What you should see</summary>

A short list of PurveX rules, each with an Action of Allow or Block and Enabled set to True or False. To practice reading a port, try a built-in rule: `Get-NetFirewallRule -DisplayName "Remote Desktop - User Mode (TCP-In)" | Get-NetFirewallPortFilter` should show port 3389. Being able to say what a rule does, and on which port, is exactly the skill the challenge asks for.

</details>


```check
prompt: A firewall rule shows Action Block and Enabled False, and its port filter shows 3389. What is it doing right now?
level: 2
* Nothing. It would block Remote Desktop, but it's switched off :: Enabled False means the rule exists but isn't being applied.
Blocking Remote Desktop :: Check Enabled first. A rule that's switched off blocks nothing.
Allowing Remote Desktop :: The rule's action is Block. It just isn't switched on.
why: Read a rule in three parts: what it does, whether it's on, and which port it covers. Together they tell you its real effect.
```

```match
prompt: Match each command to its job.
Get-NetFirewallPortFilter = Find which port a rule blocks
Disable-NetFirewallRule = Switch off a bad rule but keep it
Get-FileHash = Check two copies of a file match
```

<div class="pv-tolab">
<span class="pv-tolab__label">Take it to the lab</span>
<a href="/range/phase-1/week-1#the-weekend-incident-report">Challenge · The Weekend Incident Report</a>
<span class="pv-tolab__skill">Proves · Tell confidentiality, integrity and availability apart on a real incident</span>
</div>
