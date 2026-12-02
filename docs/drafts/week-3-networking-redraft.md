# Week 3 networking challenge: redraft for review

Status: draft for review. Nothing in the portal has changed yet.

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

Week 3 becomes two challenges. Challenge A teaches how a network works, on the student's own lab. Challenge B, further down, is the capture incident.

### The story

It's your first week on the PurveX Financial IT team. Before Alex Rivera lets you near an incident, he wants you to map the network you'll be working on: what web01 is, where it sits, how it finds things, and what it can reach. Halfway through, Priya Nair on the help desk gets a call that "the internet is down" on web01. Your map is how you tell her it isn't.

| Person | Lab title | Role in the story |
|---|---|---|
| Alex Rivera | IT Systems Administrator | Your lead, wants the network map |
| Priya Nair | Help Desk Technician | Brings you the "internet is down" call |

### Lab facts this challenge relies on

These come from the lab build, so each answer below is grounded in it:
- **Subnet:** web01 and dc01 both launch into the same subnet, `10.60.1.0/24` (`lab-environment/hosted/terraform/main.tf`).
- **Gateway:** AWS always puts the subnet's router at the first usable address, so web01's default gateway is `10.60.1.1`.
- **Outbound traffic:** web01 can reach the internet only on TCP 80 and 443. Ping (ICMP) out to the internet is blocked by the pod's firewall rules.
- **The name dc01:** this is not the domain controller's real name. The server was never renamed, so its own name is an automatic Amazon one. web01 reaches it as `dc01` only because the lab writes that name into web01's `/etc/hosts` file.
- **Web server:** web01 runs nginx on port 80. It is Ubuntu 24.04.
- **dc01's IP address:** this differs for every student. The portal can already check an answer against each student's own dc01 address (the `dcip` lab answer).

### Briefing

> **Map the Network**
>
> Can you explain how web01 talks to the rest of the network, before anyone asks you to fix it?
>
> Alex wants a one-page map of the network you'll be supporting. Every answer comes from the machine itself, not from a diagram someone drew years ago.
>
> - Where web01 sits, and how it gets out
> - How it turns a name into an address
> - What it serves, and how a connection really starts
>
> Done when you can answer the help desk's "internet is down" call from evidence.
> You'll need your hosted lab running, with both machines reachable.

---

### A1 · Who Am I on This Network?

> **Alex Rivera · IT · 8:30 AM**
> Start with the machine you're on.
> Every map starts with "you are here".

**Task:** On web01, find its IP address and the size of its network. Report the prefix length, the number after the slash.

**Answer:** `24` (also accept `/24` and `255.255.255.0`)

**Hints**
1. Open a terminal on web01 and run `ip addr`.
2. Find the network card `ens5`. Its address is on the line that starts with `inet`.
3. The address ends in a slash and a number. That number is the prefix length.

**Wrong answers to catch**
- `127.0.0.1/8` or `8`: "That's `lo`, the loopback address every machine has to talk to itself. Look at `ens5`."
- An address that starts `10.60.1.`: "That's the address itself. Report the number after the slash."

**Why it matters:** `/24` means the first three numbers are the network and the last one is the machine. Every machine whose address starts `10.60.1.` is on the same local network as web01, and can be reached without a router.

---

### A2 · Private or Public?

> **Alex Rivera · IT · 8:45 AM**
> Now ask the internet who it thinks you are.
> It won't say the same thing.

**Task:** Compare web01's own address with the address the internet sees. Report which private address range web01's own address belongs to.

**Answer:** `10.0.0.0/8` (also accept `10/8` and `10.0.0.0`)

**Hints**
1. You already have web01's own address from the last ticket.
2. Run `curl https://ifconfig.me`. That's the address the internet sees. It's a different number.
3. There are three private ranges: `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. Which one does web01's own address start with?

**Wrong answers to catch**
- `192.168.0.0/16`: "That's the range most home routers use. Check what web01's address actually starts with."
- The ifconfig.me address: "That's the public address the internet sees. The question is about web01's own address."

**Why it matters:** A private address only means something inside the network. On the way out, it's swapped for a public one. That swap is called NAT, and it's why two networks can both use `10.60.1.5` without clashing.

---

### A3 · Where's the Door Out?

> **Alex Rivera · IT · 9:00 AM**
> Anything that isn't local goes through one address.
> Put it on the map.

**Task:** Find the router web01 sends everything to when the destination isn't on its own network. Report its address.

**Answer:** `10.60.1.1`

**Hints**
1. Run `ip route`.
2. Find the line that starts with `default`. That's the route for "everywhere else".
3. The address after `via` is the default gateway.

**Wrong answers to catch**
- `10.60.1.0/24`: "That's the local network itself. Look at the `default` line."

**Why it matters:** When a user "can reach the printer but not the internet", the gateway is the first thing to check. Local traffic doesn't need it. Everything else does.

---

### A4 · Find the Domain Controller

> **Alex Rivera · IT · 9:15 AM**
> Everything at this firm leans on dc01.
> Find its address, and tell me whether web01 can reach it directly.

**Task:** From web01, find dc01's IP address and report it.

**Answer:** dc01's own address, checked against each student's lab (`dcip`)

**Hints**
1. Run `ping -c 3 dc01`. The address appears in brackets on the first line.
2. Compare it with web01's address. Both start `10.60.1.`, so they're on the same `/24`, and web01 reaches dc01 directly without the gateway.

**Wrong answers to catch**
- `10.60.1.1`: "That's the gateway. Ping dc01 and read its address."
- web01's own address: "That's web01. You want dc01's address."

**Why it matters:** "Can these two machines talk directly?" comes down to whether their addresses share a network. Here they do, so if they couldn't talk, the router wouldn't be the problem.

*Confirm on a live lab: ping to dc01 relies on the domain controller's default firewall rule allowing ping. If it doesn't, the hint switches to `getent hosts dc01`.*

---

### A5 · How Does It Know That Name?

> **Alex Rivera · IT · 9:30 AM**
> Here's something most people never check.
> The server isn't actually called dc01. So how does web01 know where dc01 is?

**Task:** Find the file on web01 that turns the name `dc01` into an address. Report its full path.

**Answer:** `/etc/hosts`

**Hints**
1. Run `getent hosts dc01`. It looks a name up the same way programs on web01 do.
2. Before asking a DNS server, Linux checks a local file of names and addresses.
3. Run `cat /etc/hosts`. The dc01 line is there.

**Wrong answers to catch**
- `/etc/resolv.conf`: "That file says which DNS server to ask. The dc01 entry is in the file Linux checks before DNS."

**Why it matters:** A machine checks its own hosts file before DNS. A stale line in that file can send one machine to the wrong place while every other machine works, which makes it a classic "only my PC" ticket.

---

### A6 · Ask the Directory's DNS

> **Alex Rivera · IT · 9:45 AM**
> dc01 is also the firm's DNS server.
> Ask it where the directory service lives. Machines find it the same way.

**Task:** Ask dc01's DNS server for the LDAP service record of `purvexfinancial.local`. Report the port it points to.

**Answer:** `389`

**Hints**
1. Run `dig @dc01 _ldap._tcp.purvexfinancial.local SRV`. The `@dc01` asks dc01 directly instead of web01's usual DNS server.
2. In the ANSWER SECTION, an SRV record lists four things: priority, weight, port, and the server's name.
3. Report the port.

**Wrong answers to catch**
- `53`: "53 is the DNS port you just asked on. Report the port the record points to."
- `100` or `0`: "That's the weight or the priority. The port is the third number."

**Why it matters:** This is how a Windows machine finds a domain controller: it asks DNS where the LDAP service is. When joining a PC to the domain fails, DNS is the first suspect.

*Extra lesson in the hint text: run the same query with Wireshark capturing and filter `dns`. The query goes over UDP, not TCP.*

---

### A7 · Who's Listening Here?

> **Alex Rivera · IT · 10:00 AM**
> Last piece of the map: what web01 itself serves.
> Something is answering on port 80.

**Task:** List the ports web01 is listening on, and report the program behind port 80.

**Answer:** `nginx`

**Hints**
1. Run `sudo ss -tlnp`. It lists TCP ports in the listening state, with the program behind each one.
2. Find the line for `:80`.
3. The program's name is in the last column, inside `users:(("...`.

**Wrong answers to catch**
- `sshd`: "That's port 22, for remote shells. Find port 80."
- `xrdp`: "That's 3389, the remote desktop you're using right now. Find port 80."

**Why it matters:** Every open port is a service someone has to look after. A help desk needs to know what's on 80 before they can say why "the internal site is down".

---

### A8 · How a Connection Starts

> **Alex Rivera · IT · 10:15 AM**
> Before any data moves, the two machines shake hands.
> Catch one and tell me what dc01 says back first.

**Task:** Capture on web01 while it connects to dc01 on port 389. Report the two TCP flags in dc01's first reply.

**Answer:** `SYN, ACK` (also accept `SYN-ACK` and `SYNACK`)

**Hints**
1. Start Wireshark on `ens5` with the display filter `tcp.port == 389`.
2. In a terminal, run `nmap -sT -p 389 dc01`. It opens one full connection.
3. You'll see three packets: web01's SYN, dc01's reply, then web01's ACK. Click dc01's reply and read the flags in the Info column.

**Wrong answers to catch**
- `SYN`: "That's web01's opening packet. Report dc01's reply."
- `RST`: "That's how nmap closes the connection afterwards. Report the reply in the middle of the handshake."

**Why it matters:** SYN, SYN-ACK, ACK is the start of every TCP connection. A SYN that never gets a reply means something in between is dropping traffic. That one fact settles a lot of "is it the network or the app?" arguments.

---

### A9 · "The Internet Is Down"

> **Priya Nair · Help Desk · 10:30 AM**
> Someone on Operations says the internet is down on web01. They tried to ping Google and got nothing back.
> Can you check before I escalate it?

**Task:** From web01, ping `8.8.8.8`, then load `https://www.google.com` with curl. Report the packet loss the ping shows, as a percentage.

**Answer:** `100` (also accept `100%`)

**Hints**
1. Run `ping -c 4 8.8.8.8` and read the summary line at the end.
2. Now run `curl -I https://www.google.com`. A line starting `HTTP/` means the web works.
3. So ping fails and the web works. Report the ping's packet loss.

**Wrong answers to catch**
- `0`: "Check the summary line at the end of the ping. Did any replies come back?"

**Why it matters:** The firewall rules only let web01 out on the web ports, 80 and 443. Ping uses ICMP, which isn't allowed out, so it fails while browsing works. "Ping fails" doesn't mean "the internet is down". Tell Priya the internet is up, and close the ticket.

**Closing note:** The map is done: your address and network, the gateway, dc01, how names resolve, what web01 serves, and how a connection starts. Next, Challenge B uses this map in a real incident.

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
4. In the middle pane, expand Lightweight Directory Access Protocol → bindRequest → authentication. The `simple` field is the password.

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
3. Click the `bindResponse` packet. Its result is in the Info column and under Lightweight Directory Access Protocol → bindResponse → resultCode.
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

## Part 4: What changes in code when this is approved

| File | Change |
|---|---|
| `frontend/src/content/academy/phase-1/week-3/challenge-map-the-network.md` | New file: Challenge A, nine tickets |
| `frontend/src/lib/academy-content.ts` | Add "Challenge: Map the Network" to Week 3, ahead of the incident |
| `frontend/src/lib/academy-missions.ts`, `academy-certs.ts`, `academy-proof.ts` | New ticket IDs for A1–A9, with skills and proof labels |
| `frontend/src/content/academy/phase-1/week-3/challenge-network-change.md` | Replace with the tickets above |
| `frontend/src/lib/academy-missions.ts` | New titles and prompts for w3-01 to w3-05 |
| `frontend/src/lib/academy-mission-lab.ts` | Move the "svc-settlements is disabled" check from w3-04 to w3-05 |
| `frontend/src/lib/academy-proof.ts` | Move the INC-1057 proof job to w3-05. Relabel the network items: Wireshark (w3-01), File Recovery from a Capture (w3-02), Scheduled Job Discovery (w3-03), TLS and Certificates (w3-04) |
| `frontend/src/lib/academy-certs.ts` | Re-map skills to the new ticket order |
| `lab-environment` | No change needed. Everything above uses what the lab already builds |

### Students who already did the old challenge

Anyone who finished the current ticket 4 has `svc-settlements` disabled and may have deleted the cron job on web01. For them, the new ticket 1 captures nothing, because nothing is sending. The lab marks INC-1057 as planted, so rebuilding does not re-create it. Before release, pick one:
- **A reset step in the portal** that re-enables the account and puts the cron file and sudo rule back. This is the most work, but the cleanest for students.
- **A note in ticket 1 for anyone who sees no `bindRequest` after three minutes,** telling them to re-enable the account and rebuild their web01. This is the least work.

### Not in this draft (next steps)

- **Shorter lessons.** Turn the seven Week 3 readings into short notes in front of the ticket that uses them. Keep the full lessons as optional reading.
- **Role split.** Help desk students get "can't reach it" troubleshooting: DNS, IP settings, ping. SOC students get this capture challenge. The ticket queue already has DNS tickets that could seed the help desk version.
- **Check on one live lab before release.** Four things rest on default behaviour rather than the build files: ping to dc01 (A4), `curl https://ifconfig.me` getting through (A2), what openssl prints on port 636 (Ticket 4), and the `invalidCredentials` reply (Ticket 5).
