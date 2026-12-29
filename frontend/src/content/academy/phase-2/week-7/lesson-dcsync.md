```predict
prompt: Domain controllers copy changes to each other all day, including password hashes. What happens if an ordinary account is given the right to ask for those copies?
* It can pull every password hash in the domain, without ever signing in to the domain controller :: That is DCSync. The domain controller hands the data over because the request looks like normal replication.
Nothing extra, since the account would still need to sign in to the domain controller to do it :: Requesting replication data is not a sign-in at all. It is a direct protocol request the domain controller answers for anyone holding the right permission, logged the same way two domain controllers talking to each other would be.
why: DCSync abuses a feature, not a bug. The defense is knowing exactly who holds replication rights and noticing when anyone else uses them.
```

### DCSync
<!-- art: server -->

Domain controllers keep each other up to date through replication. When a password changes on one, the others ask for the change and receive it, including the password hash. That request is a normal, documented part of Active Directory, and it is controlled by two permissions on the domain:

| Right | GUID | What it allows |
| :---- | :---- | :---- |
| DS-Replication-Get-Changes | 1131f6aa-9c07-11d1-f79f-00c04fc2dcd2 | Ask for changes to directory objects |
| DS-Replication-Get-Changes-All | 1131f6ad-9c07-11d1-f79f-00c04fc2dcd2 | Ask for changes including secret data such as password hashes |

**DCSync** is an attacker using those rights from an ordinary computer. Tools such as **Mimikatz** send the same request a domain controller would, and the real domain controller answers with the hashes, including the **krbtgt** account's, which lets an attacker forge tickets for anyone. ATT&CK files it as **OS Credential Dumping: DCSync** (T1003.006).

By default only Domain Admins, Enterprise Admins, Administrators and the domain controllers themselves hold these rights. So the attacker either already has one of those accounts, or has given the rights to an account they control, which is a persistence trick in itself.

```check
prompt: Which right does an account need to pull password hashes by replication?
level: 2
* DS-Replication-Get-Changes-All, alongside DS-Replication-Get-Changes :: The "All" right is the one that includes secret data. Attackers need both.
DS-Replication-Get-Changes alone :: That returns changes without the secret data. The "All" right adds the password hashes.
Domain Users membership :: Ordinary users hold neither right by default.
why: The "All" right is the dangerous one. Any account holding it that is not a domain controller or a top admin group deserves a hard look.
```

### Seeing It in the Log

DCSync leaves no files and no sign-in to the domain controller's desktop, so it is invisible unless the right auditing is on. When the Directory Service Access audit subcategory is enabled, and the domain object's audit settings cover it, each replication request is recorded as **event 4662**, "An operation was performed on an object".

The event is noisy, so you read two fields to find the signal:

- **Properties** contains the GUID of the right that was used, such as 1131f6ad-…, Get-Changes-All
- **Subject** names the account that made the request

A 4662 with a replication GUID is normal when the Subject is a domain controller's computer account, which ends in $. When the Subject is a person or a service account, it is a **DCSync**, and one of the most serious findings an analyst can make.

<div class="pv-ref">
<p class="pv-ref__term">Event 4662 · An operation was performed on an object</p>
<dl>
<dt>Needs</dt><dd>Directory Service Access auditing · a domain-object SACL that covers replication</dd>
<dt>Read</dt><dd>Subject Account Name · Properties (the GUIDs)</dd>
<dt>Normal</dt><dd>Replication GUIDs from domain controller accounts ending in $</dd>
<dt>Not normal</dt><dd>1131f6ad-… from any user or service account</dd>
</dl>
</div>

```check
prompt: A 4662 shows Properties {1131f6ad-9c07-11d1-f79f-00c04fc2dcd2}, and the Subject is DC02$. What is it?
level: 2
* Normal replication between domain controllers :: DC02$ is a domain controller's computer account. This is what replication looks like.
A DCSync attack :: Only if the Subject is not a domain controller. Here it is one.
A failed sign-in :: 4662 records an operation on an object, not a sign-in.
why: The same GUID is routine or critical depending on who used it. The Subject field is what turns a noisy event into a finding.
```

### Turning It On

Directory Service Access auditing is off by default on many domain controllers, which is why DCSync so often goes unseen. Turning it on is a single command, though a full production setup also adds an audit entry on the domain object and sends the events to a central log:

```powershell
auditpol /set /subcategory:"Directory Service Access" /success:enable
```

```check
prompt: Why do defenders turn on Directory Service Access auditing before they need it?
level: 2
* Because a DCSync that happens while it is off leaves nothing to find afterwards :: Auditing only records from the moment it is enabled. It cannot recover the past.
Because it stops DCSync from working :: Auditing records attacks. It does not block them.
Because it is required to use Active Directory :: AD works without it. That is why it is so often left off.
why: Detection has to be in place before the attack. An analyst's job includes making sure the evidence will exist next time.
```
