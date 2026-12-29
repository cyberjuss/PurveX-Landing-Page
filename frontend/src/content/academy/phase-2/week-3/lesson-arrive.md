```predict
prompt: What is the most common way a payload reaches an employee at a financial firm?
* Email :: Phishing, with an attachment or a link, has been the leading way in for years. Everyone has an inbox and everyone opens mail from strangers as part of the job.
A USB stick left in the car park :: It happens, but it is rare compared with email, which reaches every employee every day.
why: Email reaches every employee, costs almost nothing to send and can be tailored using the research from the reconnaissance stage. That is why most delivery defenses sit on the mail flow.
```

### How Payloads Arrive
<!-- art: network -->

**Delivery** is any way the attacker gets their weapon in front of the target. ATT&CK groups these routes under the **Initial Access** tactic, and although the list is long, a handful of routes account for most real intrusions:

| Route | What it looks like | ATT&CK |
| :---- | :---- | :---- |
| Phishing attachment | An email carrying a file the reader is meant to open | T1566.001 |
| Phishing link | An email with a link to a malicious download or a fake sign-in page | T1566.002 |
| Public-facing application | Exploiting a flaw in a server the firm exposes to the internet | T1190 |
| External remote services | Signing in to a VPN or remote desktop with stolen or guessed credentials | T1133 |
| Drive-by download | A compromised website that delivers malware to visitors | T1189 |
| Supply chain | A trusted vendor's software or update carrying the payload | T1195 |

Notice that the routes split into two families. Some need a person to act, by opening a file or clicking a link, while others need no person at all, only a flaw or a working password. The first family is defended by mail filtering and by people who recognize a lure, and the second by patching, multi-factor authentication and not exposing what does not need exposing.

```match
prompt: Match each delivery to its route.
level: 1
Phishing attachment = invoice.pdf.exe arrives in a Finance inbox
Phishing link = An email asks staff to "re-verify" their account on a look-alike page
Public-facing application = An unpatched web server is exploited directly from the internet
External remote services = A VPN account with a guessed password is used from abroad
```

### Why Delivery Leaves Evidence

Delivery is the first stage that has to touch the firm's systems, so it is the first stage that reliably leaves evidence. An email passes through the mail gateway, which logs it. A file lands somewhere, with a time and a location. A web request passes through the proxy. Each of these records answers the questions that decide how big the incident is.

These are the records worth collecting for any suspicious delivery:

- **The message itself**, with its full headers
- **The file**, its hash and where every copy landed
- **The time it arrived**, which anchors the rest of your timeline
- **Who received it**, because every recipient is a possible victim

```check
prompt: Sam Whitfield reports a suspicious email and says they deleted it. What do you lose?
level: 2
* The headers and the attachment, which are the best evidence of who sent it and what it carried :: A deleted message often still exists in the gateway or the mailbox's recovery folder, but it is no longer in your hands.
Nothing, because the threat is gone :: Other people may have the same message, and you now have less to search for.
Only the subject line :: The headers and the file are the part you needed most.
why: Reported messages are evidence. The right advice to staff is to report and leave it, so the analyst can read the headers and find every other copy.
```

### What Stops Delivery

Most of the controls in a modern firm are aimed at delivery, and an analyst needs to know them because the question after every incident is which one should have caught it:

- **Mail filtering** checks the sender's authenticity, scans attachments and blocks risky file types such as .exe
- **Attachment sandboxing** opens suspicious files in a throwaway machine to watch what they do
- **Web filtering** blocks known bad and newly registered sites
- **Multi-factor authentication** stops a guessed or stolen password working on its own
- **Patching** removes the flaws that public-facing attacks need
- **Staff who report** turn every employee into a sensor

```check
prompt: An attachment ending in .pdf.exe reached a Wealth Management advisor. Which control most clearly failed?
level: 2
* Attachment filtering on the mail gateway, which should block executable file types :: An .exe has no business reason to arrive by email at a wealth management firm.
Multi-factor authentication :: MFA protects sign-ins. It has nothing to do with which attachments get through.
Patching :: A disguised program does not need a software flaw. It needs someone to run it.
why: Matching the failure to the control is how an incident turns into an improvement. Here the fix is a rule on the gateway, not a new tool.
```
