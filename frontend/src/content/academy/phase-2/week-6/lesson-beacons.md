```predict
prompt: A person browsing the web makes connections at random times. An implant checks in every 15 minutes exactly. Which is easier to spot in a day of logs?
* The implant, because its timing is regular :: People are irregular. Machines on a timer repeat themselves, and repetition stands out when you line connections up by time.
The person, because they make more connections :: Volume hides things. Regularity reveals them.
why: Beaconing is the steady rhythm of check-ins. Measuring the gaps between connections is one of the oldest and most reliable ways to find C2.
```

### Beacons
<!-- art: radar -->

Most implants do not hold a connection open all day, because a long-lived connection is easy to notice. Instead they **beacon**. They wake up on a timer, check in with the C2 server, ask for orders, and go back to sleep. Each check-in is a short connection to the same place.

That rhythm is the beacon's weakness. Line up a host's connections to one destination by time, measure the gaps between them, and a beacon shows the same gap again and again:

- **The interval** is the time between check-ins, such as 15 minutes
- **Jitter** is a random variation attackers add, such as plus or minus 20 percent, so the gaps are less regular
- **The count** follows from the interval. A 15-minute beacon checks in 4 times an hour, 96 times a day

Even with jitter, a beacon's gaps cluster around one value, while a person's are scattered. Network tools such as RITA and Zeek were built to score exactly that.

```check
prompt: A beacon checks in every 15 minutes with no jitter. How many check-ins does it make in 24 hours?
level: 1
* 96 :: Four an hour, times 24 hours.
24 :: That would be once an hour.
15 :: That is the interval in minutes, not the count.
why: Knowing the count lets you check a log quickly. If a destination appears 96 times a day on one host, you have probably found the beacon.
```

### Seeing It in Sysmon

On a Windows host, Sysmon records network connections as **event ID 3**. Each one names the program that made the connection, the destination address and the destination port. That ties the network evidence back to a process, which is what the network alone cannot do.

So the same beacon shows up three ways in your lab:

| Evidence | Where | What it gives you |
| :---- | :---- | :---- |
| The task | Task Scheduler | The command, the address and the interval |
| The process | Sysmon event 1 | Each run of PowerShell, with its parent |
| The connection | Sysmon event 3 | The destination and port each time it calls |

When all three agree, you no longer need to guess. The task starts the process, and the process makes the connection.

```check
prompt: Which Sysmon event ID records a network connection?
level: 1
* 3 :: Event 3 is Network connection, with the process, destination address and port.
1 :: Event 1 is Process creation.
22 :: Event 22 is a DNS query, which is related but not the connection itself.
why: Event 3 is the link between a network destination and the program behind it.
```

### The Rule That Let It Out

If the firm's outbound firewall only allows what it needs, a beacon has to get through somehow. Sometimes it rides on a rule that is already too broad. Sometimes the attacker adds their own allow rule with a harmless-sounding name, which is the same disguise trick as the task's name.

Outbound rules that name one specific outside address and port, with a vague name and no owner, are worth reading closely. An allow rule exists to permit something, so the question is always the same. What does it permit, and who asked for it?

```check
prompt: An outbound allow rule named "Office Telemetry Upload" permits TCP 9443 to one documentation address. What is it most likely for?
level: 2
* Letting the beacon out :: It allows exactly the destination and port the task calls, and nothing a real Office upload would use.
Microsoft 365 telemetry :: Microsoft's services do not live in a documentation range and do not use 9443.
Nothing, because allow rules do not matter if the task is disabled :: The rule would still let any future implant out to the same place.
why: A rule shaped exactly like the C2 traffic is part of the C2. Cutting the line means dealing with the rule as well as blocking the address.
```
