```predict
prompt: A ransomware group encrypts a firm's files. Before encrypting, what do most groups now do first?
* Copy the data out, so they can threaten to publish it as well :: This is called double extortion. Restoring from backup no longer ends the problem.
They encrypt immediately, since getting paid fast matters more than taking the time to copy data out first :: The extra time is worth it to most groups now. Stealing data first adds a second way to pressure the victim, one that still works even when backups make the encryption itself pointless.
why: Theft usually comes before damage. Catching the theft is often the last chance to stop both.
```

### What Attackers Come For
<!-- art: gauge -->

ATT&CK describes the end of an intrusion with a few tactics, and they map neatly onto what attackers want from a firm like PurveX:

| Goal | What it looks like | ATT&CK tactic |
| :---- | :---- | :---- |
| Gather data | Finding and copying files, mailboxes and databases into one place | Collection (TA0009) |
| Take it out | Moving the gathered data to a server the attacker controls | Exfiltration (TA0010) |
| Own the domain | Taking password hashes for every account, including the most powerful | Credential Access (TA0006) |
| Do damage | Encrypting files, deleting backups, stopping services | Impact (TA0040) |

Most real intrusions do more than one. A typical ransomware case gathers data, takes it out, takes the domain's credentials so it can reach every server, and only then encrypts. Each step leaves evidence, and an analyst who catches the first one can stop the rest.

```match
prompt: Match each finding to the tactic it belongs to.
level: 2
Client files copied into one folder on a share = Collection
A large upload to an unknown server late at night = Exfiltration
Every account's password hash copied from the domain controller = Credential Access
Backups deleted and files renamed with a new extension = Impact
```

### Why Financial Firms Are Targets

A wealth management firm holds exactly what attackers can turn into money, from names and account numbers to balances and identity documents for wealthy clients. That data supports fraud and resale, and the firm's legal duty to protect it makes extortion more likely to pay. Regulators also expect the firm to report a breach quickly, which is why knowing exactly what was taken, and when, matters as much as stopping it.

That last point shapes how you work this stage. Every finding has to answer three questions for the people who will report it. **What data, how much of it, and did it leave?**

```check
prompt: You find client records copied into an archive on an IT share. What is the most important open question?
level: 2
* Whether the archive left the network :: Staged data is a near miss. Data that left is a breach, with legal duties attached.
Who created the IT share :: Useful context, but it does not change what the firm has to report.
How big the share is :: The size of the share says nothing about what was taken.
why: Staged and exfiltrated are different outcomes with very different consequences. The answer decides what the firm tells regulators and clients.
```

### Catching It Early

The best time to catch this stage is before it finishes. **Collection** is slow and noisy compared with the stages before it. Data has to be found, copied and gathered somewhere, and those copies land in places they do not belong. That is the window an analyst can use.

These are the signs to watch for:

- **Sensitive files appearing somewhere new**, such as client records on an IT share
- **Archives with names like "export" or "backup"** that nobody in IT made
- **Large outbound transfers**, especially at night or to a new destination
- **An account reading far more files than usual**, across shares it does not normally use

```check
prompt: Which of these is the earliest sign of Actions on Objectives?
level: 2
* A new archive of client records on a share it does not belong on :: That is Collection. Nothing has left yet, so stopping it here prevents the breach.
A large upload to an unknown server :: That is Exfiltration. By the time you see it, the data may already be gone.
A ransom note on a file server :: That is Impact, the very end of the chain.
why: Collection comes before Exfiltration and Impact. Catching it gives the firm the chance to stop the theft rather than report it.
```
