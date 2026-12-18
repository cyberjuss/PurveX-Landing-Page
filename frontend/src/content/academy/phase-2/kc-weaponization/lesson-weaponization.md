### Weaponization
<!-- art: bug -->

Weaponization is the stage where an attacker builds or obtains the tool that will exploit a weakness found during Reconnaissance, most often malware paired with an exploit for one specific flaw. All of it happens on the attacker's own systems, before anything reaches the target, which is why a defender almost never sees it. MITRE ATT&CK's closest match is the [Resource Development (TA0042)](https://attack.mitre.org/tactics/TA0042/) tactic, covering how attackers set up what every later stage depends on: servers they rent or compromise, and malware or tools they write, buy, or modify. Its sub-techniques name the pieces plainly: [T1587, Develop Capabilities](https://attack.mitre.org/techniques/T1587/) for something built from scratch, and [T1588, Obtain Capabilities](https://attack.mitre.org/techniques/T1588/) for something bought, rented, or stolen, including malware (T1588.001), tools (T1588.002), and exploits (T1588.005).

A CVE (Common Vulnerabilities and Exposures) is a public record of one specific weakness, and it's usually where Weaponization starts. A CVE advisory on its own is not a weapon. It's a description of what's broken, and often a proof-of-concept, a demonstration that the flaw is real, built by a researcher to prove the point rather than to cause damage. Turning a proof-of-concept into something an attacker actually uses against a real target, reliably, without crashing it or getting caught, is real engineering work, and it's exactly the work this stage names. That gap is also why a patch closes the door before a weapon ever gets built against it: a weakness that no longer exists can't be weaponized no matter how good the attacker's tooling is.

The same logic applies to off-the-shelf attacker tools. Frameworks like Cobalt Strike or Sliver are legitimate, publicly documented tools built for red-team testing, and they're also commonly repurposed by real attackers, obtained rather than developed from scratch. Knowing that a tool exists and what it's capable of is threat intelligence a SOC can act on even without ever seeing the tool itself in a log, because it tells you what Delivery and Installation are likely to look like once this particular tool shows up.

Since the target can't see this stage directly, the defenses against it work indirectly. Patching a known CVE before an attacker weaponizes it removes the weakness the tool would depend on. Reading a vendor's advisory the day it's published, rather than the day it becomes exploited, is the difference between closing a door before anyone tries it and discovering it was never locked. That's why patching, and watching the Delivery stage that follows, carry far more of a SOC's defensive weight than Weaponization itself ever will.

<div class="pv-ref">
<p class="pv-ref__term">Weaponization</p>
<dl>
<dt>Is</dt><dd>Building or buying the payload, matched to a known weakness</dd><dt>Where</dt><dd>Off your network. You cannot see it directly</dd><dt>ATT&CK</dt><dd>TA0042 Resource Development: T1587 develop, T1588 obtain</dd><dt>Your move</dt><dd>Patch the CVE before it gets weaponized, and watch Delivery instead</dd></dl>
</div>
