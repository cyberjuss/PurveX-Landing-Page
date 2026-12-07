### Actions on Objectives
<!-- art: server -->

Actions on Objectives is the final stage, where the attacker does what they came for. That might be stealing data, encrypting it for ransom or disrupting operations. Every earlier stage existed to make this moment possible. It's also where the cost to the organization is clearest, which is why defenders work so hard to stop the six stages before it.

Because attackers want different things, MITRE ATT&CK splits this final goal across more than one tactic. [Collection (TA0009)](https://attack.mitre.org/tactics/TA0009/) and [Exfiltration (TA0010)](https://attack.mitre.org/tactics/TA0010/) cover data theft. [Impact (TA0040)](https://attack.mitre.org/tactics/TA0040/) covers disruption or destruction, such as ransomware encrypting a file share.

Once an incident reaches this stage, the SOC's job shifts from prevention to containment and scoping. There's no next step left to stop. What matters now is cutting off the access that got the attacker here and finding out what they reached. That's why every earlier lesson in this phase is about catching an intrusion before it gets this far.

<div class="pv-ref">
<p class="pv-ref__term">Actions on Objectives</p>
<dl>
<dt>Is</dt><dd>Doing what they came for</dd><dt>Here</dt><dd>Staging data to steal, or DCSync for password hashes</dd><dt>Catch</dt><dd>Data on a share it does not belong on · 4662 replication from a non-DC</dd></dl>
</div>
