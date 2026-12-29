```predict
prompt: Two flaws affect software PurveX uses. One scores 9.8 out of 10 and nobody has seen it used. The other scores 7.8 and attackers are using it right now. Which should be patched first?
* The 7.8 that is being used right now :: A flaw in active use is a present danger. A high score measures how bad it could be, not whether anyone is doing it.
The 9.8, because the score is higher :: The score is the worst case. Evidence of real attacks changes the order.
why: Severity scores measure potential damage. Whether a flaw is being exploited in the wild is what tells you how soon the damage is likely to arrive.
```

### Vulnerability Intelligence
<!-- art: radar -->

Many weapons are built around a specific flaw in a specific product. When those flaws become public, they get an identifier, a severity score and, sometimes, a warning that attackers are already using them. Reading those three things quickly is part of Tier 1 work, because when a report says "the group used CVE-2023-23397", you need to know at once whether PurveX is exposed and how urgent that is.

The three sources you will use:

- **CVE** (Common Vulnerabilities and Exposures) gives each public flaw an ID, such as CVE-2023-23397. The ID is just a name, so every vendor, scanner and report can talk about the same flaw.
- **CVSS** (Common Vulnerability Scoring System) scores how severe a flaw is, from 0.0 to 10.0. The National Vulnerability Database (NVD) publishes a score for most CVEs.
- **CISA's Known Exploited Vulnerabilities catalog (KEV)** lists flaws that the US Cybersecurity and Infrastructure Security Agency has evidence are being used in real attacks.

### Reading a CVSS Score

The score is grouped into bands, and the band is usually what people say out loud:

| Score | Severity |
| :---- | :---- |
| 0.0 | None |
| 0.1 to 3.9 | Low |
| 4.0 to 6.9 | Medium |
| 7.0 to 8.9 | High |
| 9.0 to 10.0 | Critical |

Behind the number, the CVSS vector says why the score is what it is. It records whether the flaw can be reached over the network, whether the attacker needs an account, and whether a user has to do something. A Critical flaw that needs no user interaction and no account, reachable over the network, is the kind that gets patched the same week.

```match
prompt: Match each CVSS score to its severity band.
level: 1
9.8 = Critical
7.8 = High
5.4 = Medium
2.1 = Low
```

### Severity Is Not Urgency

The most common mistake with vulnerability data is treating the score as the priority. A score describes how bad a flaw could be in general. It does not know whether PurveX runs the affected version, whether the vulnerable part is exposed, or whether anyone is exploiting it.

So when a CVE lands on your desk, work through it in this order:

- **Does the firm run the affected product and version?** If not, it can wait.
- **Is it in CISA's KEV catalog?** If so, it is being used in real attacks now.
- **What does the vector say?** Network-reachable with no user action moves it up.
- **Then the score**, to compare flaws that are otherwise similar.

```check
prompt: A report names a Critical CVE in a mail server PurveX does not run. A second, High CVE affects Outlook, which every PurveX laptop runs, and it is on the KEV list. What do you flag first?
level: 2
* The High Outlook CVE :: The firm runs Outlook everywhere and the flaw is being exploited. That is real exposure right now.
The Critical mail server CVE :: The firm does not run that product, so the higher score does not apply here.
Neither, until both are rescored :: The data you need is already there. The firm's exposure decides it.
why: Exposure plus active exploitation beats a high score on software you do not run. That ordering is the whole of vulnerability triage at Tier 1.
```

### From Intelligence to Something You Can Block

Weaponization ends with a finished weapon, and the most useful thing a defender can do at this stage is make sure that weapon is recognized on arrival. Every fact you collect becomes an **indicator**, something specific another tool can look for:

- **The file hash**, for the mail gateway and endpoint block lists
- **The real file type and the name pattern**, for an email rule that catches the next variant
- **The CVE**, for patching, which removes the flaw the weapon needs
- **The ATT&CK technique**, so the next report about the same behavior is linked to this one

```check
prompt: Threat Intel confirms a caught attachment targets a known Outlook flaw that is already patched at PurveX, and gives you its hash. What is the best next step?
level: 2
* Add the hash to the block lists and confirm every machine really has the patch :: The hash stops reused copies, and checking the patch confirms the flaw it needs is really gone.
Do nothing, because the flaw is patched :: A machine that missed the update is exactly where this weapon would work.
Uninstall Outlook firm-wide :: That would stop the business, and patching already removes the flaw.
why: Intelligence is only useful once it is turned into an action, a block, a check, or a patch confirmed rather than assumed.
```
