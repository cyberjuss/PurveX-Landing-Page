### Installation
<!-- art: keys -->

Installation is where the attacker sets up a way to keep the foothold gained during Exploitation, such as a backdoor account or malware that survives a restart. From their point of view, getting in once shouldn't mean being locked out the first time someone notices. Without this stage, they'd have to repeat Exploitation every time they lost access, which is slow and risks detection each time.

Two techniques name the two paths to the same goal. Create Account: Domain Account ([T1136.002](https://attack.mitre.org/techniques/T1136/002/)) is a brand new account with no HR record behind it, the kind of backdoor an attacker leaves so a stolen password being reset doesn't lock them out. Account Manipulation ([T1098](https://attack.mitre.org/techniques/T1098/)) does the same job differently, by escalating an account they already control, for example quietly adding a standard account to Domain Admins. Each one writes a different event: a new account creation is logged as event 4720, while adding an existing account to a privileged group is logged as event 4728.

The second path has a real advantage for an attacker, which is worth naming plainly. A brand new account is itself a red flag the moment someone checks for it, a name on a roster that HR never issued. An existing account quietly given more power keeps all the history, access patterns and apparent legitimacy it already had. There's no new name to notice, only a permission that changed. That makes Account Manipulation genuinely stealthier, at the cost of needing an account to escalate in the first place.

Your best defense against Installation is routine, not a clever detection. Check new accounts and privileged group membership against what HR and change tickets authorized, on a fixed schedule, not only after something has already gone wrong. Neither a new account nor a group change is suspicious by itself; your own IT team makes both constantly. What turns either one into a finding is whether it's checked against an actual record of who authorized it.

<div class="pv-ref">
<p class="pv-ref__term">Installation</p>
<dl>
<dt>Is</dt><dd>Staying in after the first run</dd><dt>Path 1</dt><dd>T1136.002, a new account, logged as event 4720</dd><dt>Path 2</dt><dd>T1098, an existing account escalated, logged as event 4728</dd><dt>Catch</dt><dd>Routine review against HR and change-ticket records, on a schedule</dd></dl>
</div>
