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

## Part 2: The redraft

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

## Part 3: What changes in code when this is approved

| File | Change |
|---|---|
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
- **Subnets and the handshake.** Either add a ticket that uses them, or move them out of Week 3.
