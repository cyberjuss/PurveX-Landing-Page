```predict
prompt: A rule alerts on every sign-in after 10 PM. Last night it fired for an IT administrator patching servers during an approved change window. What kind of alert is that?
* A benign true positive :: The rule did exactly what it was built to do, and the activity was real, but it was authorized and harmless.
A false positive :: A false positive is a rule firing on something that did not happen as described. This sign-in really happened.
why: Telling "the rule was wrong" from "the rule was right, and it was fine" matters, because only the first one means the rule needs fixing.
```

### Triage
<!-- art: radar -->

**Triage** is the word hospitals use for deciding who needs a doctor first. In a SOC it means the same thing, deciding quickly and with evidence what an alert is and how urgently it needs a person. A busy SOC can receive more alerts in a shift than anyone could investigate fully. Triage makes sure the dangerous ones are not stuck waiting behind the harmless ones.

Every alert ends up in one of these buckets:

| Verdict | What it means | Example at PurveX |
| :---- | :---- | :---- |
| **True positive** | The rule fired and something bad really happened | A password spray that ended in a successful sign-in |
| **Benign true positive** | The rule fired correctly, but the activity was allowed | An administrator signing in at midnight during an approved change |
| **False positive** | The rule fired on something that did not happen as it describes | Antivirus flags the firm's own signed software after a faulty signature update |
| **Undetermined** | You cannot tell yet | An odd file whose owner nobody has reached |

Some tools call the second verdict a *benign positive*. It means the same thing.

"Undetermined" is a real verdict, not a failure. Saying exactly what you do not know yet, and what would settle it, is far more useful than guessing.

```sort
prompt: Sort each alert into its verdict.
level: 2
True positive: A new scheduled task calls out to an unknown address every 15 minutes | A service account signs in half a second after a password spray against it
Benign true positive: A backup job signs in at 01:00 inside its approved window | IT runs net group "Domain Admins" during an access review with a ticket
False positive: A rule flags a known-good file because a signature update was faulty | A "new administrator" alert fires because the rule misread a group being renamed
```

### Severity

Once you know an alert is real, you decide how serious it is. Most SOCs weigh two things:

- **Impact:** what is at risk if this is what it looks like. Client data, money leaving the firm and administrator accounts sit at the top for a firm like PurveX.
- **Urgency:** how fast it could get worse. Something still happening, or due to happen soon, outranks something that is over.

A single wrong-password failure is low on both. A client list copied to a personal folder the night before its owner leaves the firm is high on both, even though nothing has left the building yet.

### Escalation

**Escalating** means handing a case to someone with more authority or skill, and at Tier 1 it is one of the most important things you do. It is not an admission that you could not cope. It is how the SOC gets the right person onto the right problem in time.

Escalate when any of these is true:

- **Something worked.** A success after failures, a file that ran, data that moved.
- **Money, client data or administrator accounts may be at risk.**
- **It is still happening**, or something harmful is scheduled to happen.
- **The fix needs authority you do not have**, such as disabling a person's account or blocking a vendor.

A good escalation is short and complete, covering what you found, the evidence, what you have already done and what you think should happen next. Escalating early with a clear note is rarely the wrong call. Escalating late, or with "something looks weird", often is.

```check
prompt: A real Wealth Management account copied 4,000 client records to a folder named Personal at 22:00, the night before its owner's last day. You have not reached the owner. What do you do?
level: 2
* Escalate now, with the evidence, and say what is still unconfirmed :: Client data is at risk and the owner leaves tomorrow. You do not need to prove theft to escalate a case this serious.
Wait until you have reached the owner and can say for sure :: By then the owner may be gone, and the copy with them. Escalate with what you have.
Close it, because the account is real :: A real account is exactly what an attacker who has stolen one would use.
why: Escalation is decided by impact and urgency, not by certainty. Say clearly what is proven and what is not, and let Tier 2 decide with you.
```
