```predict
prompt: An attacker wants valid PurveX usernames before trying any passwords. Where do they most likely get them first?
* Public sources such as staff profiles and the firm's own website :: Names on LinkedIn plus the firm's email format give a good list of likely usernames without touching a single PurveX system.
By triggering a password reset and reading the confirmation email for the real username :: That still means contacting PurveX's own systems, which can leave a trace. Public profiles and the firm's email format give the same list without ever touching anything PurveX can log.
why: Attackers collect what they can quietly first. Guessing against the firm's own systems comes later, and that is the part you can see.
```

### Reconnaissance
<!-- art: search -->

**Reconnaissance** is the attacker's research phase. Before they send anything, they want to know who works at the firm, how usernames and email addresses are formed, which systems face the internet and what software those systems run. The better their research, the more convincing their phishing email and the fewer guesses they need later.

Analysts split reconnaissance into two kinds, and the difference decides whether you can ever see it:

- **Passive reconnaissance** never touches the target. The attacker reads public websites, staff profiles, job adverts that list the firm's software, public DNS records and old breach dumps. None of it reaches PurveX's logs.
- **Active reconnaissance** interacts with the target directly. Scanning the firm's public addresses, probing its mail server and trying account names against a sign-in page all send traffic to PurveX systems, so all of them can leave a record.

So when people say reconnaissance is invisible, they mean the passive part. The active part is often the first moment a defender can see an attack coming, sometimes days or weeks before anything is delivered.

```sort
prompt: Passive or active? Sort each piece of research.
level: 1
Passive: Reading staff profiles on LinkedIn | Finding the firm's software in a job advert | Searching an old breach dump for PurveX addresses
Active: Scanning PurveX's public addresses for open ports | Trying made-up account names against the sign-in service | Sending an email to see which addresses bounce
```

### What a SOC Can See

The active reconnaissance that reaches a domain controller usually shows up as failed sign-ins. An attacker who has a list of likely usernames needs to know which ones are real, and the cheapest way to find out is to try them. Windows records each failure as **event 4625**, and the event says why the sign-in failed.

That reason is the whole point. A failure against a name that does not exist is reported differently from a failure against a real account with the wrong password. So without any special tooling, a Security log can tell you when someone is checking which names exist, which is reconnaissance, rather than guessing passwords for names they already know, which is an attempt to get in.

Here is what to look for:

- **Several names that nobody at the firm has**, especially ones that sound plausible, like `backup.admin`
- **Every attempt from one source**, close together in time
- **Each name tried once or twice**, because the attacker only needs to know whether it exists

### Discovery: Reconnaissance From the Inside

There is a second kind of research you will meet constantly, and it happens after the attacker is already in. Once they control one account, they ask the domain itself who the administrators are, which machines exist and which groups matter. ATT&CK files this under the **Discovery** tactic rather than Reconnaissance, because the attacker is now working from inside the network.

Commands such as `net group "Domain Admins" /domain` and `nltest /dclist:` are ordinary tools that administrators also use, which is exactly why they are useful to attackers. What gives them away is context, a Finance user's account running them, from a workstation, at a strange hour. Process logging, such as Sysmon on your domain controller, records each command with the account that ran it and the program that started it, so you can judge that context.

```check
prompt: Sysmon shows jordan.ellis, a Finance analyst, running net group "Domain Admins" /domain from a Finance laptop. What is the strongest reason to treat it as suspicious?
level: 2
* A Finance analyst has no job reason to list domain administrators :: The command is harmless in IT's hands. The account and the context are what make it suspicious.
The net command is malware :: net.exe is a built-in Windows program that administrators use every day.
The /domain switch only works for attackers :: It works for anyone. It simply sends the question to a domain controller instead of the local machine.
why: Discovery commands are built-in tools, so the command alone proves nothing. Who ran it and why is what turns it into a finding.
```

### Where Reconnaissance Sits on the Job

At Tier 1, reconnaissance on its own is rarely an emergency. Nothing has been delivered and nothing has run, so the usual response is to record it, note the source and keep watching. What changes everything is a success. If the same source that was testing names later signs in, the case has moved from research to Exploitation, and it needs escalating at once.

- **Record** the names tried, the source address and the time window
- **Check** whether any real account was hit, and whether any attempt succeeded
- **Watch** the source for the next stage
- **Escalate** the moment a sign-in from that source works

```check
prompt: You find twelve failed sign-ins against names that do not exist, all from one address, and nothing else from it. What should you do?
level: 2
* Record it as reconnaissance, note the source, and watch for a success :: Nothing has worked yet, so this is research. A later success from the same source is what makes it urgent.
Reset every user's password straight away :: No real account was tried, so no real password is at risk.
Close it, because failures mean the attack did not work :: Reconnaissance is meant to fail. It is the attacker learning, and the next step is coming.
why: Reconnaissance tells you an attack is being prepared. Your job is to record it well enough that the next stage is recognized the moment it starts.
```
