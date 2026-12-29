```predict
prompt: You find a beacon. You delete the task straight away. What could go wrong?
* The attacker notices the beacon has stopped, and switches to another way in you have not found yet :: A sudden silence tells them they have been seen. Containment works best when it is complete and quick.
Nothing, the attacker is out :: Only if this was their only way in, which you rarely know at this point.
why: Cutting C2 is a decision about timing as well as technique. Teams first learn what they can from the channel, then cut every known path at once.
```

### Cutting the Line
<!-- art: firewall -->

Once you have found a C2 channel, you want it closed. How you close it matters, because the channel is evidence, and the attacker on the other end is watching for signs they have been found.

A good containment of C2 has three properties:

- **Scoped**, so it blocks the attacker's destination without breaking anything the business needs
- **Layered**, so it blocks the address and removes whatever let the traffic out in the first place
- **Recorded**, so every change is in the ticket and can be undone or repeated elsewhere

That is why the usual first move is a **firewall block, not a deletion**. A block rule for the destination stops every check-in at once, from every process on the host, whatever the attacker has installed. The task and the files stay where they are as evidence.

### A Scoped Block

A scoped outbound block names exactly one direction, one action and one remote address. In PowerShell:

```powershell
New-NetFirewallRule -DisplayName "INC-1075 Beacon Block" -Direction Outbound -Action Block -RemoteAddress 203.0.113.91 -Group "PurveX Lab"
```

The name carries the ticket number, so anyone who finds the rule later knows why it exists. Windows Firewall applies Block rules ahead of Allow rules, so this block wins even while an allow rule for the same address is still enabled. You still turn the allow rule off, because leaving it in place means one deleted block is enough to reopen the line.

```check
prompt: Why put the ticket number in the block rule's name?
level: 1
* So anyone who finds the rule later knows why it exists and where the evidence is :: A rule nobody can explain is the next person's mystery, or the next attacker's disguise.
Because Windows requires it :: Windows accepts any name. It is a team habit, not a requirement.
So the rule runs faster :: The name has no effect on how the rule works.
why: Every change made during an incident should lead back to its ticket. That is how a firm audits its own response.
```

### The Order of Steps

Each step either keeps evidence or reduces risk, and the order puts evidence first without leaving the line open for long:

```order
prompt: Put the containment of a C2 channel in order.
level: 2
Record the destination, port and interval from the task and Sysmon
Add a scoped outbound block for the destination
Disable the allow rule that let the traffic out
Search other hosts for the same destination and process pattern
```

```check
prompt: The block rule is in place and the allow rule is disabled. A colleague asks whether to delete the task too. What do you say?
level: 2
* Export it and disable it, but keep it until the investigation is finished :: The block has stopped the channel. The task is now evidence, and deleting it loses what it can tell the next analyst.
Delete it now, the faster the better :: The channel is already closed. Speed now matters less than keeping the evidence.
Leave it enabled so the attacker does not notice :: With the line cut, an enabled task only keeps running a command that can no longer reach anything, and it could be changed to do something worse.
why: Containment stops the harm. Eradication removes the attacker's footholds once the investigation has what it needs. Mixing the two up loses evidence.
```
