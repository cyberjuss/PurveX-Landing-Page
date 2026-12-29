```predict
prompt: Riley reads your ticket at 7 AM and has to message you twice to understand it. What went wrong?
* The ticket left out facts Riley needed to act :: A good ticket answers the questions its reader will have before they ask them.
Riley did not read it carefully enough :: Tickets are read quickly, by tired people, often during an incident. Writing for that reader is part of the job.
why: The test of a ticket is simple. Can the next person act on it without finding you first?
```

### Writing the Ticket
<!-- art: ticket -->

The ticket is the only part of your investigation most people will ever see. Tier 2 reads it to decide what to do next. The next shift reads it to carry on. An auditor may read it months later, and you will read it yourself when the same thing happens again. If the work is not in the ticket, as far as the SOC is concerned **it did not happen**.

A good investigation note has the same shape every time:

| Part | What goes in it |
| :---- | :---- |
| **Summary** | One line: what this is, in plain words, and how sure you are |
| **The five Ws** | What, when, where, who and why it matters, each with its source |
| **Evidence** | Exact values: paths, timestamps, account names, event IDs, hashes |
| **Actions taken** | What you already did, such as a file moved to Quarantine or a team told to hold |
| **Open questions** | What you could not confirm yet, and what would confirm it |
| **Recommendation** | What you think should happen next, and who should do it |

### Write It for a Stranger

Write as if the reader has never heard of the alert and cannot reach you. That means:

- **Exact values, not descriptions.** `02:14 on Saturday 7 November`, not "overnight". `jordan.ellis`, not "a Finance user".
- **Facts kept apart from judgment.** "The account's owner is jordan.ellis" and "I have not confirmed Jordan made the change" belong next to each other, and both belong in the ticket.
- **Sources named.** "From Get-Acl", "from event 4624", "from the user's Description". Anyone can repeat your check.
- **Corrections recorded.** If an AI summary or an earlier note got something wrong, say what and how you know. The next reader may have seen the wrong version.
- **No guesses dressed as facts.** "Probably fine" is not a finding. "Benign true positive: the job's owner confirmed by phone at 07:40" is.

```sort
prompt: Belongs in the ticket or not? Sort each line.
level: 1
In the ticket: The full path of the file | What you have already done about it | What you could not confirm yet
Leave it out: Your opinion of the employee | An AI summary pasted in unchecked | "Looks bad, please check"
```

### Short and Complete

Short and complete are not opposites. A strong note is often under ten lines, because every line carries a fact. Compare:

> Weird file on the Finance share overnight, looks suspicious, can someone take a look?

> **Suspected payment fraud, not yet confirmed.** Text file on the Finance share asks Accounts Payable (AP) to change a vendor's bank details. Written 02:14 Sat, outside the owner's hours (Description). Owner jordan.ellis (Get-Acl), not yet reached. Approver line empty. File moved to Quarantine and AP asked to hold. Next: call the vendor on the number on file.

The first takes ten seconds to write and an hour to follow up. The second takes five minutes to write and none to follow up.

```check
prompt: Which line would you cut from a ticket to make it stronger?
level: 2
* "In my experience these are usually nothing." :: It is an opinion with no evidence behind it, and it nudges the reader toward closing.
"File owner: jordan.ellis, from Get-Acl." :: That is an exact fact with its source. It is exactly what a ticket needs.
"Not yet confirmed with the account's owner." :: An open question, stated plainly, tells Tier 2 what is left to do.
why: Every line in a ticket should be a fact, a source, an action or an open question. Anything else slows the reader down.
```
