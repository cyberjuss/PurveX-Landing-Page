### Actions on Objectives
<!-- art: server -->

Actions on Objectives is the final stage, where the attacker does what they came for. That might be stealing data, encrypting it for ransom, or disrupting operations outright. Every earlier stage existed to make this moment possible, and it's also where the cost to an organization is clearest, which is why defenders work so hard to stop the six stages before it rather than meet the attacker here.

Because attackers want different things, MITRE ATT&CK splits this final goal across more than one tactic. [Collection (TA0009)](https://attack.mitre.org/tactics/TA0009/) covers gathering the data an attacker is after, often into one staged location before it goes anywhere, which is [Local Data Staging (T1074.001)](https://attack.mitre.org/techniques/T1074/001/). An attacker rarely sends data out the moment they touch it. Collecting it into one place first means fewer, larger transfers to manage instead of many small ones that each risk drawing attention. [Exfiltration (TA0010)](https://attack.mitre.org/tactics/TA0010/) covers it actually leaving the network, and [Impact (TA0040)](https://attack.mitre.org/tactics/TA0040/) covers disruption or destruction instead, such as ransomware encrypting a file share.

This stage has a second shape that isn't about files at all: [DCSync (T1003.006)](https://attack.mitre.org/techniques/T1003/006/), which you may have already caught in the Keys to the Domain campaign. DCSync doesn't steal a document. It asks a domain controller for password hash data using Active Directory's own replication rights, the same rights real domain controllers use to stay in sync with each other. The evidence that proved it wasn't a stolen file turning up somewhere. It was event 4662, directory service access, carrying the Control Access right together with the specific replication properties, requested by an account that wasn't a real domain controller.

Once an incident reaches this stage, the SOC's job shifts. There's no next step left to stop, so the work becomes containment and scoping: cutting off the access that got the attacker here, and finding out exactly what they reached. That's why every earlier lesson in this phase has been about catching an intrusion before it gets this far, and it's why the chain you'll review next, across all four of this phase's real campaigns, is worth reading as one pattern rather than four separate stories.

<div class="pv-ref">
<p class="pv-ref__term">Actions on Objectives</p>
<dl>
<dt>Is</dt><dd>Doing what they came for</dd><dt>Shape 1</dt><dd>Data staged (T1074.001), then exfiltrated or held for ransom</dd><dt>Shape 2</dt><dd>DCSync (T1003.006), replication rights abused for password hashes</dd><dt>Job shifts to</dt><dd>Containment and scoping. There's no next step left to prevent</dd></dl>
</div>
