# Week 3 networking challenge: redraft for review

Status: Challenge A is built on this branch and waits on signing the lab script. Challenge B is still a draft.

Every command, file name and answer below was checked against how the lab is built:
`frontend/src/lib/academy-hosted.ts` (web01 setup), `lab-environment/purvex-financial-ad/Build-Environment.ps1` (INC-1057, the share, the staff list) and `lab-environment/hosted/image/build-image.ps1` (the domain controller is Windows Server 2022).

---

## Part 1: What is wrong with the current challenge

### Facts that are wrong in the lab

1. **Ticket 2's answer is wrong.** It says port 389 is open and 636 is "closed or filtered". On a Windows Server 2022 domain controller, Active Directory always listens on 636, and the firewall rule for it is on by default. A scan from web01 shows both ports open. What 636 is missing is a certificate: nothing in the build gives dc01 one, so a TLS connection on 636 is dropped during the handshake. The scan also lists the Global Catalog ports 3268 and 3269, which speak LDAP too, so "find the two LDAP lines" is not true either.
2. **Ticket 5 contradicts ticket 2.** Ticket 2 says there is no safer port to use. Ticket 5 then says the fix is LDAPS on 636, and never mentions that LDAPS cannot work until dc01 has a certificate.
3. **Ticket 4's steps are in an order that cannot work.** It has the student disable the account and delete the sudo rule, then says "if you closed the capture, rerun the job". By then the job cannot run.
4. **Ticket 4 is not checked the way it reads.** It asks for three actions: disable the account, delete the cron job, delete the sudo rule. The portal only checks the first one. The answer it asks for, the file name, has nothing to do with those actions.

### Story problems

5. **Priya Shah does not exist.** The lab has one Priya: Priya Nair, a help desk technician in IT, not Operations.
6. **Jordan Ellis is a staff accountant in Finance.** In ticket 5 he speaks for an Operations report he does not own.
7. **"Nobody remembers setting it up" does not hold up.** The account is labelled in Active Directory as "Nightly Settlement Job", with a description of what it does. Anyone can look it up in ten seconds.
8. **A "nightly" job runs every three minutes,** and the story never notices.
9. **A new technician disables a production service account and deletes a server's scheduled job** with no word from the person who owns it. That teaches the wrong habit.

### Why it is dull

10. **The best moment is buried.** Seeing a password in plain text is ticket 3, after an hour of reading and two warm-up tickets.
11. **Ticket 1's first step, "confirm it can still reach the domain controller", does nothing.** It is not graded and nothing later uses it.
12. **The week teaches things the challenge never uses.** Subnets and the three-way handshake are lessons, but no ticket asks about either.

---

## Part 2: Challenge A · Map the Network (fundamentals)

Week 3 becomes two challenges. Challenge A teaches how a network works using the tools a help desk uses every day, mostly on Windows, and ends with two real faults planted in the lab for students to find. Challenge B, further down, is the capture incident.

### The story

It's your first week on the PurveX Financial IT team. Before Alex Rivera lets you near an incident, he wants you to map the network from both machines: web01, the Ubuntu server, and dc01, the Windows domain controller. In this lab, dc01 also stands in for a staff PC, the way the help desk would sit at someone's desk.

Halfway through, real tickets start coming in. Jordan can't reach the intranet. Riley can't open the settlement report site. Then Priya Nair on the help desk gets a call that "the internet is down". Your map, and the tools you used to build it, are how you find out what's actually wrong.

| Person | Lab title | Role in the story |
|---|---|---|
| Alex Rivera | IT Systems Administrator | Your lead, wants the network map |
| Jordan Ellis | Staff Accountant, Finance | Can't reach the intranet (fault 1) |
| Riley Kwan | Settlements Coordinator, Operations | Can't open the report site on web01 (fault 2) |
| Priya Nair | Help Desk Technician | Brings you the "internet is down" call |

### Tools covered

| Tool | Where | Ticket |
|---|---|---|
| `ip addr`, `ip route` | web01 | A1, A2 |
| `ipconfig /all` | dc01 | A3 |
| `ping`, `tracert`, `arp -a` | dc01 | A4 |
| `nslookup` | dc01 | A5, A7 |
| `netstat -ano`, `tasklist` | dc01 | A6 |
| `ping` vs `nslookup`, the hosts file | dc01 | A7 (fault) |
| `Test-NetConnection`, `Get-NetFirewallRule` | dc01 | A8 (fault) |
| `ping`, `curl` | web01 | A9 |

### Lab facts this challenge relies on

From the lab build:
- **Subnet:** web01 and dc01 both launch into the same subnet, `10.60.1.0/24` (`lab-environment/hosted/terraform/main.tf`). Traffic between them is allowed on every port.
- **Gateway:** AWS always puts the subnet's router at the first usable address, so the default gateway is `10.60.1.1`.
- **Outbound traffic:** both machines can reach the internet only on TCP 80 and 443. Ping (ICMP) to the internet is blocked by the pod's firewall rules.
- **dc01's DNS:** once it becomes a domain controller, dc01 uses itself as its DNS server and forwards outside names to AWS (`lab-environment/hosted/image/setup.ps1`). So `nslookup` on dc01 asks dc01.
- **The name dc01:** the server was never renamed, so its real computer name is an automatic Amazon one. web01 reaches it as `dc01` only because the lab writes that name into web01's `/etc/hosts`. On dc01 itself, use its IP address or `localhost`.
- **web01's web server:** nginx on port 80.
- **IP addresses differ for every student.** The portal can already check an answer against each student's own dc01 address (the `dcip` lab answer).

**New lab faults (need adding to `Build-Environment.ps1`, hosted pods only):**
- **INC-1151 · Stale intranet entry:** a line in dc01's hosts file, `C:\Windows\System32\drivers\etc\hosts`, reading `192.0.2.25  intranet  intranet.purvexfinancial.local`. There is no `intranet` record in DNS. `192.0.2.25` is a documentation-only address that nothing answers.
- **INC-1152 · Leftover maintenance block:** an outbound firewall rule on dc01 named `PurveX Maint - Block Web Out`, in the `PurveX Lab` group. It blocks TCP to remote port 80 on the local subnet. Ping still works, so it only shows up when you test the port.

### Briefing

> **Map the Network**
>
> Can you map how PurveX Financial's network works, then use that map to find what's really broken?
>
> Alex wants a map of the network you'll be supporting, built from the machines themselves. Then the tickets start.
>
> - Where each machine sits, and how it gets out
> - How names turn into addresses, and who answers
> - Two real faults, and one call that isn't a fault at all
>
> Done when both faults are found and fixed, and the "internet is down" call is closed with evidence.
> You'll need your hosted lab running, with both machines reachable.

---

### A1 · You Are Here (web01, `ip addr`)

> **Alex Rivera · IT · 8:30 AM**
> Start on web01. Every map starts with "you are here".
> Write down its address. You'll need it later today.

**Task:** On web01, find its IP address and the size of its network. Report the prefix length, the number after the slash.

**Answer:** `24` (also accept `/24` and `255.255.255.0`)

**Hints**
1. Open a terminal on web01 and run `ip addr`.
2. Find the network card `ens5`. Its address is on the line that starts with `inet`.
3. The address ends in a slash and a number. Note the whole address, then report the number.

**Wrong answers to catch**
- `8`: "That's `lo`, the loopback address every machine uses to talk to itself. Look at `ens5`."
- An address starting `10.60.1.`: "That's the address. Keep it for later, and report the number after the slash."

**Why it matters:** `/24` means the first three numbers name the network and the last one names the machine. Anything starting `10.60.1.` is on web01's local network. Notice that `10.` is a private range: the internet sees a different, public address.

---

### A2 · The Door Out (web01, `ip route`)

> **Alex Rivera · IT · 8:45 AM**
> Anything that isn't local leaves through one address.
> Put it on the map.

**Task:** Find the router web01 sends traffic to when the destination isn't on its own network. Report its address.

**Answer:** `10.60.1.1`

**Hints**
1. Run `ip route`.
2. Find the line that starts with `default`. It's the route for "everywhere else".
3. The address after `via` is the default gateway.

**Wrong answers to catch**
- `10.60.1.0/24`: "That's the local network itself. Look at the `default` line."

**Why it matters:** When someone "can reach the printer but not the internet", the gateway is the first thing to check. Local traffic doesn't use it. Everything else does.

---

### A3 · Who Does dc01 Ask? (dc01, `ipconfig /all`)

> **Alex Rivera · IT · 9:00 AM**
> Now the Windows side. `ipconfig /all` is the first thing you'll run on any PC at this firm.
> Tell me which DNS server dc01 uses.

**Task:** On dc01, open a Command Prompt and run `ipconfig /all`. Report the DNS server it uses.

**Answer:** dc01 points at itself. Accept `127.0.0.1`, `::1`, or dc01's own address (`dcip`).

**Hints**
1. Open Command Prompt on dc01 and run `ipconfig /all`.
2. Find the network adapter with an IPv4 Address. Ignore any that say "Media disconnected".
3. Read the DNS Servers line.

**Wrong answers to catch**
- `10.60.1.1`: "That's the Default Gateway line. Look for DNS Servers."
- `169.254.169.253`: "That's where dc01 sends names it can't answer itself. It isn't in ipconfig. Read the DNS Servers line."

**Why it matters:** A domain controller is the firm's DNS server, so it asks itself. Every staff PC should list the domain controller as its DNS server too. A PC pointed at the wrong DNS server can browse the web but can't find the domain, which is a classic "I can't sign in" ticket.

*Confirm on a live lab whether the line shows `127.0.0.1`, `::1` or dc01's own address. All three are accepted.*

---

### A4 · How Close Is web01? (dc01, `ping`, `tracert`, `arp -a`)

> **Alex Rivera · IT · 9:15 AM**
> From dc01, prove web01 is right next to it.
> How many routers sit between them?

**Task:** From dc01, ping web01's address from A1, then trace the route to it. Report how many hops the trace shows.

**Answer:** `1`

**Hints**
1. On dc01, run `ping <web01's address>`. Four replies mean the two can reach each other.
2. Run `tracert -d <web01's address>`. `-d` skips name lookups, so it's fast.
3. Count the numbered lines before "Trace complete".
4. Then run `arp -a`. web01's address now sits next to a physical (MAC) address, which dc01 learned when it pinged.

**Wrong answers to catch**
- `0`: "Count the numbered lines in the tracert output."
- `2` or more: "Make sure you traced web01's address from A1, not an outside address."

**Why it matters:** One hop means no router in between: the two machines share a local network and talk directly using MAC addresses, which is what `arp -a` shows. When a trace shows hops you didn't expect, traffic is taking a different path than you think.

---

### A5 · Where Is the Directory? (dc01, `nslookup`)

> **Alex Rivera · IT · 9:30 AM**
> Every Windows PC finds the domain controller through DNS.
> Ask DNS the same question a PC asks.

**Task:** On dc01, use `nslookup` to look up the LDAP service record for `purvexfinancial.local`. Report the port it points to.

**Answer:** `389`

**Hints**
1. Run `nslookup -type=SRV _ldap._tcp.purvexfinancial.local`.
2. The answer lists a priority, a weight, a port, and the server's name.
3. Report the port.

**Wrong answers to catch**
- `53`: "53 is the port DNS itself uses. Report the port the record points to."
- `100` or `0`: "That's the weight or the priority. Look for the line that says port."

**Why it matters:** This is how a Windows PC finds a domain controller: it asks DNS where the LDAP service is. When joining a PC to the domain fails, DNS is the first suspect.

---

### A6 · Who's Listening? (dc01, `netstat -ano`, `tasklist`)

> **Alex Rivera · IT · 9:45 AM**
> Port 389 is open on dc01. Something has to be listening on it.
> Find out which program.

**Task:** Find the process listening on port 389 on dc01. Report the program's name.

**Answer:** `lsass.exe` (also accept `lsass`)

**Hints**
1. Run `netstat -ano | findstr :389`. Find a line in the LISTENING state.
2. The last column is the process ID, the PID.
3. Run `tasklist /fi "PID eq <that number>"` to name it.

**Wrong answers to catch**
- A number: "That's the PID. Use `tasklist` to turn it into a program's name."

**Why it matters:** `netstat -ano` turns "is anything listening?" into "which program, and which process ID?". On a domain controller, the directory runs inside `lsass.exe`, the same process that checks every password. Mapping ports to programs is how you spot a service that shouldn't be there.

---

### A7 · Fault: Jordan Can't Reach the Intranet (dc01, `ping` vs `nslookup`)

> **Jordan Ellis · Finance · 10:00 AM**
> The intranet won't load on my PC. It worked last month.
> IT moved it somewhere, I think?

*In this lab, dc01 stands in for Jordan's PC.*

**Task:** On dc01, run `ping intranet`, then `nslookup intranet`. Find what made them disagree, report the address `ping` tried, and remove the cause.

**Answer:** `192.0.2.25`

**Hints**
1. `ping intranet` times out, but shows the address it tried in brackets.
2. `nslookup intranet` asks the DNS server directly, and DNS has no such name.
3. So where did `ping` get an address? Windows checks one local file before DNS.
4. Open Notepad as administrator and open `C:\Windows\System32\drivers\etc\hosts`. Delete the `intranet` line and save.

**Wrong answers to catch**
- dc01's own address: "That's the DNS server answering. Report the address `ping` tried."
- `hosts`: "Right cause. Now report the address that line sent `ping` to."

**Why it matters:** `ping` and browsers check the hosts file before DNS, while `nslookup` goes straight to DNS. When those two disagree, look for a stale line in the hosts file. It's the classic "only my PC" ticket.

---

### A8 · Fault: Riley Can't Open the Report Site (dc01, `Test-NetConnection`, `Get-NetFirewallRule`)

> **Riley Kwan · Operations · 10:30 AM**
> The settlement report site on web01 won't open from my PC.
> Everyone keeps telling me web01 is up.

*In this lab, dc01 stands in for Riley's PC. The site is web01's web server on port 80.*

**Task:** From dc01, test web01 by ping and by port 80. Find the rule on dc01 blocking it, report its name, then disable it.

**Answer:** `PurveX Maint - Block Web Out`

**How it's checked:** the lab confirms the rule is disabled or removed (the existing `fwRuleOff` check).

**Hints**
1. In PowerShell, run `Test-NetConnection <web01's address> -Port 80`. Ping succeeds but the TCP test fails, so the machine is up and something is blocking the port.
2. A block on the PC itself is often an outbound firewall rule. Run `Get-NetFirewallRule -Direction Outbound -Action Block -Enabled True | Select DisplayName`.
3. Disable it with `Disable-NetFirewallRule -DisplayName "<the name>"`, then run the test again.

**Wrong answers to catch**
- `80`: "That's the port being blocked. Report the rule's name."
- `PurveX Temp - Vendor RDP`: "That's an inbound rule for remote desktop. You're looking for an outbound block."

**Why it matters:** "Ping works" only proves the machine is up. `Test-NetConnection -Port` tests the actual service. Ping works but the port fails means a firewall, not a dead server. This settles a lot of "is it the network or the app?" arguments.

---

### A9 · "The Internet Is Down" (web01, `ping`, `curl`)

> **Priya Nair · Help Desk · 11:00 AM**
> Someone in Operations says the internet is down on web01. They tried to ping Google and got nothing back.
> Can you check before I escalate it?

**Task:** From web01, ping `8.8.8.8`, then load `https://www.google.com` with curl. Report the packet loss the ping shows, as a percentage.

**Answer:** `100` (also accept `100%`)

**Hints**
1. Run `ping -c 4 8.8.8.8` and read the summary line at the end.
2. Run `curl -I https://www.google.com`. A line starting `HTTP/` means the web works.
3. Ping fails and the web works. Report the ping's packet loss.

**Wrong answers to catch**
- `0`: "Check the summary line at the end. Did any replies come back?"

**Why it matters:** The firewall only lets the lab out on the web ports, 80 and 443. Ping uses ICMP, which isn't allowed out, so it fails while browsing works. "Ping fails" doesn't mean "the internet is down". Tell Priya the internet is up, and close the ticket.

**Closing note:** The map is done: addresses, the gateway, DNS, the hops between machines, and who listens on what. Two faults were found and fixed, and one false alarm was closed with evidence. Challenge B uses this map in a real incident.

---

## Part 3: Challenge B · The Auditor's Question (the capture incident)

### The story in one paragraph

Compliance is getting ready for the auditor. One question on the auditor's list is whether anything on the network sends passwords in the clear. Devon Brooks asks IT to check, and Alex Rivera hands it to you. You put web01 on a capture, and within three minutes a password goes past. You find out what else went with it, trace it to the settlement job Riley Kwan's team owns, and learn it was set to every three minutes during go-live and never set back to nightly. You check whether a safe channel exists. It does not yet. Riley signs off, you shut the job's account off and prove it is off, and you hand back what the rebuild needs.

Everyone in the story exists in the lab. Each person only asks for things their job would.

| Person | Lab title | Role in the story |
|---|---|---|
| Devon Brooks | Compliance Officer | Asks the question |
| Alex Rivera | IT Systems Administrator | Your lead, hands you the work |
| Riley Kwan | Settlements Coordinator, Operations | Owns the settlement job, approves the shutdown |

### Briefing

> **The Auditor's Question**
>
> Can you prove whether anything on the network is sending passwords in the clear?
>
> The auditor arrives next week, and one question on the list is whether any system sends passwords where anyone could read them. Compliance wants a real answer, not a guess.
>
> - What crosses the network from web01 when nobody is watching
> - Where it comes from, and who owns it
> - Whether a safe way to send it exists today
>
> Done when the exposed account is shut off with its owner's approval, and you can show it no longer signs in.
> You'll need your hosted lab running, with both machines reachable.

---

### Ticket 1 · Listen to the Wire (w3-01)

> **Devon Brooks · Compliance · 9:05 AM**
> The auditor will ask whether anything on our network sends passwords in plain text.
> I'd rather find out from you than from them.

**Task:** On web01, start a Wireshark capture and leave it running for at least three minutes. Filter for `ldap`, and report the password you find.

**Answer:** `Autumn2026`

**Hints**
1. Open Wireshark on the web01 desktop and double-click `ens5`, web01's network card, to start capturing.
2. Leave it running. Something on this machine signs in to the directory every few minutes, so give it up to three minutes.
3. Type `ldap` in the display filter bar and press Enter. Click the packet whose Info column reads `bindRequest`.
4. In the middle pane, expand Lightweight Directory Access Protocol → LDAPMessage → protocolOp → bindRequest → authentication. The `simple` field is the password.

**Wrong answers to catch**
- `svc-settlements@purvexfinancial.local` or `svc-settlements`: "That's the account name. The password is in the same packet, a few lines down."

**Why it matters:** An LDAP simple bind sends the password as plain text. It is not encrypted, not even encoded. Anyone who can capture traffic on this network has this password.

**Keep the capture open.** The next ticket reads the same capture.

---

### Ticket 2 · What Else Went With It (w3-02)

> **Devon Brooks · Compliance · 9:20 AM**
> If the password went over like that, I need to know what else did.
> Auditors care about the data more than the login.

**Task:** In the same capture, find the file that crossed the network right after the sign-in. Open it, and report the Reference of the largest settlement in it.

**Answer:** `SB-0930-4417`

**Hints**
1. Change the display filter to `smb2`. Look for `Create Request File` in the Info column to see the file's name.
2. Open File → Export Objects → SMB, select the `.csv`, and save it.
3. Open the saved file. Find the row with the biggest Amount and report its Reference.

**Wrong answers to catch**
- `settlement-batch-0930.csv`: "That's the file's name. Open it and read the rows inside."
- `184500.00` or `184500`: "That's the amount. Report the Reference on the same row."
- `PVX-WM-00241`: "That's the client account. Report the Reference at the start of the row."

**Why it matters:** The file is client settlement data, with account numbers and dollar amounts. It crossed the network as readable as the password. Fixing the sign-in alone would leave this exposed.

*Lab fact: the file is `settlement-batch-0930.csv` on the Finance folder of the `Shares` share, planted with three rows. The largest is SB-0930-4417 at 184,500.00. Windows Server 2022 requires SMB signing on a domain controller but not encryption, so the file body is readable in the capture.*

---

### Ticket 3 · Find the Sender (w3-03)

> **Alex Rivera · IT · 9:40 AM**
> Good catch. Before anyone panics, find what's sending it.
> If it's a scheduled job, I want the name of the script it runs.

**Task:** Find the scheduled job on web01 that sends this sign-in, and report the name of the script it runs.

**Answer:** `settlement-push.sh`

**Hints**
1. A job that runs on its own with nobody signed in is a cron job. Ubuntu keeps system-wide ones in `/etc/cron.d`.
2. Run `ls /etc/cron.d` and look for the one that did not come with Ubuntu.
3. Run `cat /etc/cron.d/purvex-settlement`. The line shows how often it runs and the full path of the script.

**Wrong answers to catch**
- `purvex-settlement`: "That's the cron file's name. Read the line inside it for the script it runs."
- `*/3` or `3`: "That's how often it runs, every three minutes. Report the script's name."

**Then the story turns:**

> **Riley Kwan · Operations · 10:05 AM**
> That's our settlement job. It's meant to run once a night.
> Every three minutes was the test schedule from go-live. Nobody set it back.

**Why it matters:** The job is not mystery malware. It's ordinary automation with a forgotten test setting, which is how most exposures like this happen. It also tells you who to ask before you change anything.

---

### Ticket 4 · Is There a Safe Way Today? (w3-04)

> **Riley Kwan · Operations · 10:20 AM**
> If plain LDAP is the problem, can we just switch the job to the encrypted version this afternoon?

**Task:** From web01, scan dc01 for ports 389 and 636. Then try a TLS connection to dc01 on port 636. Report what dc01 never sends back.

**Answer:** `certificate` (also accept `peer certificate`, `no peer certificate`)

**Hints**
1. Run `nmap -p 389,636 dc01`. Both ports show as open, so something is listening on the encrypted port.
2. Being open is not the same as working. Run `openssl s_client -connect dc01:636` and read the output.
3. The connection drops before anything is encrypted. Near the end, openssl says what it never received from dc01. Report that word.

**Wrong answers to catch**
- `636`: "That's the port. It's open, so ask the next question: does it finish a TLS handshake?"
- `389`: "389 is plain LDAP, the port the job uses now. This ticket is about what's wrong with 636."

**Why it matters:** LDAPS on port 636 needs the domain controller to prove who it is with a certificate. dc01 has none, so the encrypted door is open but leads nowhere. Switching the job to LDAPS today would just break it. A certificate comes first.

*Lab fact: Active Directory on Windows Server 2022 always listens on 636, and its firewall rule is on by default. Nothing in the build installs a certificate on dc01, so the TLS handshake fails and `openssl s_client` reports `no peer certificate available`. This replaces the old ticket 2, which said 636 was closed. It is not.*

---

### Ticket 5 · Shut It Off and Prove It (w3-05)

> **Riley Kwan · Operations · 10:45 AM**
> OK. Turn it off until it can be done properly. I'll run tonight's batch by hand.
> Just make sure that password is dead.

**Task:**
1. Disable `svc-settlements` in Active Directory.
2. With a capture running on web01, run the job once by hand: `sudo /usr/local/bin/settlement-push.sh`.
3. Filter for `ldap` and report the result dc01 sent back to the bind.
4. Then remove the job's schedule and its sudo rule from web01.

**Answer:** `invalidCredentials` (also accept `49`)

**Hints**
1. Disable the account: in Active Directory Users and Computers, open the Service Accounts folder, right-click Service Settlements and disable it. Or run `Disable-ADAccount svc-settlements` on dc01.
2. Start a capture on `ens5`, then run the job by hand in a terminal on web01. Do this before step 4: once the sudo rule is gone, you can't run it any more.
3. Click the `bindResponse` packet. Its result is in the Info column, and under Lightweight Directory Access Protocol → LDAPMessage → protocolOp → bindResponse → resultCode.
4. Remove the schedule with `sudo rm /etc/cron.d/purvex-settlement`, then the sudo rule with `sudo rm /etc/sudoers.d/purvex-settlement`.

**Wrong answers to catch**
- `success`: "dc01 still accepted the password. Check that svc-settlements is disabled, then run the job again."
- `Autumn2026`: "That's the password the job sent. Report what dc01 answered."

**How it's checked:** the lab confirms `svc-settlements` is disabled. Today that check sits on w3-04 and needs to move to w3-05.

**Why it matters:** Disabling an account is a claim. Watching the directory refuse it is proof. A disabled account in Active Directory answers a simple bind with `invalidCredentials` (code 49), the same answer as a wrong password, so nothing about the account leaks.

**Closing note for Riley (shown after solving):** To bring the job back safely:
1. Give dc01 a certificate so LDAPS works.
2. Create a new account with a new password, because the old one is burned.
3. Point the job at `ldaps://dc01` on port 636.
4. Turn on SMB encryption for the share, because the file leaked as well as the password.
5. Set the schedule back to nightly.

*Lab facts:*
- *Active Directory refuses a simple bind from a disabled account with LDAP result 49, invalidCredentials, and the sub-code 533 in the message.*
- *The job's sudo rule runs as root, so step 2 works even though the script only root can read.*

---

## Challenge B test results (December 2, 2026)

Tested by rebuilding web01's side locally: Ubuntu 24.04 (the same as web01), the exact `settlement-push.sh` the lab writes, a stand-in directory server (OpenLDAP) and a stand-in `Shares` file share (Samba) holding the planted `settlement-batch-0930.csv`, captured with tshark (Wireshark's command-line version).

| Ticket | Result | What was confirmed |
|---|---|---|
| 1 · Listen to the Wire | **Passed** | Filter `ldap` shows `bindRequest(1) "svc-settlements@purvexfinancial.local" simple`. The `simple` field reads `Autumn2026`. The hint's click path was fixed to match Wireshark's real tree. |
| 2 · What Else Went With It | **Passed** | Filter `smb2` shows `Create Request File: Finance\settlement-batch-0930.csv`. Export Objects → SMB recovers the file, and its largest row is `SB-0930-4417` at 184,500.00. |
| 3 · Find the Sender | **Passed (from the lab code)** | The cron line is written by the lab as `*/3 * * * * root /usr/local/bin/settlement-push.sh`, in `/etc/cron.d/purvex-settlement`. |
| 4 · Is There a Safe Way Today? | **Passed for the openssl output** | Whether a server resets or closes the connection at the TLS handshake, `openssl s_client` prints `no peer certificate available`. Still needs a live lab: that dc01 accepts TCP on 636 and drops the handshake, which is standard for a domain controller without a certificate. |
| 5 · Shut It Off and Prove It | **Passed for the Wireshark display** | A refused bind shows `bindResponse(1) invalidCredentials` in the Info column and `resultCode: invalidCredentials (49)` in the detail. Still needs a live lab: that Active Directory answers a disabled account with 49. This is documented AD behaviour (sub-code 533). |

**Not testable here:** anything Windows itself decides. The stand-in directory rejected the `name@domain` sign-in format that Active Directory accepts, but the password still crossed the network in the clear, which is all ticket 1 needs.

## Part 4: What changes in code when this is approved

| File | Change |
|---|---|
| `frontend/src/content/academy/phase-1/week-3/challenge-map-the-network.md` | New file: Challenge A, nine tickets |
| `frontend/src/lib/academy-content.ts` | Add "Challenge: Map the Network" to Week 3, ahead of the incident |
| `frontend/src/lib/academy-missions.ts`, `academy-certs.ts`, `academy-proof.ts` | New ticket IDs for A1–A9, with skills and proof labels |
| `frontend/src/lib/academy-mission-lab.ts` | Add a check for A8: `fwRuleOff` on `PurveX Maint - Block Web Out` |
| `lab-environment/purvex-financial-ad/Build-Environment.ps1` | Plant INC-1151 (the hosts-file line) and INC-1152 (the outbound block rule) on hosted pods, using the existing ticket-mark pattern |
| `frontend/src/content/academy/phase-1/week-3/challenge-network-change.md` | Replace with the tickets above |
| `frontend/src/lib/academy-missions.ts` | New titles and prompts for w3-01 to w3-05 |
| `frontend/src/lib/academy-mission-lab.ts` | Move the "svc-settlements is disabled" check from w3-04 to w3-05 |
| `frontend/src/lib/academy-proof.ts` | Move the INC-1057 proof job to w3-05. Relabel the network items: Wireshark (w3-01), File Recovery from a Capture (w3-02), Scheduled Job Discovery (w3-03), TLS and Certificates (w3-04) |
| `frontend/src/lib/academy-certs.ts` | Re-map skills to the new ticket order |
| `lab-environment` (Challenge B) | No change needed. Challenge B uses what the lab already builds |

### Students who already did the old challenge

Anyone who finished the current ticket 4 has `svc-settlements` disabled and may have deleted the cron job on web01. For them, the new ticket 1 captures nothing, because nothing is sending. The lab marks INC-1057 as planted, so rebuilding does not re-create it. Before release, pick one:
- **A reset step in the portal** that re-enables the account and puts the cron file and sudo rule back. This is the most work, but the cleanest for students.
- **A note in ticket 1 for anyone who sees no `bindRequest` after three minutes,** telling them to re-enable the account and rebuild their web01. This is the least work.

### Not in this draft (next steps)

- **Shorter lessons.** Turn the seven Week 3 readings into short notes in front of the ticket that uses them. Keep the full lessons as optional reading.
- **Role split.** Help desk students get "can't reach it" troubleshooting: DNS, IP settings, ping. SOC students get this capture challenge. The ticket queue already has DNS tickets that could seed the help desk version.
- **Check on one live lab before release.** These rest on standard Windows and Linux behaviour rather than the build files: the DNS Servers line in `ipconfig /all` (A3), the hop count from `tracert` (A4), `lsass.exe` on port 389 (A6), what openssl prints on port 636 (Ticket 4), and the `invalidCredentials` reply (Ticket 5).
- **Existing labs won't have the new faults.** INC-1151 and INC-1152 are planted when a lab is built, so students with a lab built before release need it rebuilt, or a portal step that plants them.
- **The TCP handshake** was in the earlier version of Challenge A. It can go in Challenge B's Ticket 1 hints, since that ticket already has students in Wireshark.
