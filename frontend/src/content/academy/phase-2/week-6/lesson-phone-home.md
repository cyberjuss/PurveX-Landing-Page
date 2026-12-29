```predict
prompt: Why do many C2 channels use HTTPS on port 443?
* Because almost every network allows it out, and it looks like ordinary web browsing :: Blocking 443 would break the web, so it is nearly always open, and encrypted traffic hides what is inside.
Because its encryption makes the traffic invisible to anyone monitoring the network :: Encryption hides the content, not the fact that a connection happened, where it went, how often, or how much data moved. Those outlines are exactly what catches most C2 regardless of the port.
why: Attackers choose channels that blend in with traffic the firm cannot block. That is why the destination and the rhythm matter more than the port.
```

### How Implants Phone Home
<!-- art: network -->

An implant needs a way to receive orders and send results. It almost always starts the conversation itself, from inside the network, because a firewall that blocks connections coming in usually allows connections going out. Once the connection is open, data can flow both ways through it.

Attackers then choose how that conversation looks on the wire. ATT&CK groups the choices under the **Command and Control** tactic (TA0011):

| Choice | What it looks like | ATT&CK |
| :---- | :---- | :---- |
| Web protocols | HTTP or HTTPS requests, often to ports 80 and 443 | Application Layer Protocol: Web Protocols (T1071.001) |
| DNS | Data hidden in DNS lookups for a domain the attacker owns | Application Layer Protocol: DNS (T1071.004) |
| A non-standard port | A protocol on a port it does not normally use, such as HTTPS on 9443 | Non-Standard Port (T1571) |
| Encryption | Traffic wrapped so its contents cannot be read | Encrypted Channel (T1573) |

None of these is unusual in itself. Web traffic and DNS are what networks are made of, which is exactly why attackers choose them. What gives C2 away is **the destination and the pattern, not the protocol**.

```check
prompt: An implant uses HTTPS to a server on port 9443. Which ATT&CK technique describes the port choice?
level: 2
* Non-Standard Port (T1571) :: HTTPS normally runs on 443. Using it on 9443 is the non-standard port.
Web Protocols (T1071.001) :: That describes using HTTPS, not the unusual port.
Encrypted Channel (T1573) :: That describes the encryption, not the port.
why: One channel can match several techniques at once. A report names each choice the attacker made, so each can be detected separately.
```

### What a Destination Tells You

The address an implant calls is the most useful single piece of C2 evidence, because you can block it, search for it everywhere and share it with other defenders. Before acting on one, an analyst checks what kind of address it is:

- **A private address**, such as 10.x, 172.16–31.x or 192.168.x (RFC 1918), never crosses the internet, so traffic to it stays inside some network
- **A documentation address**, in 192.0.2.0/24, 198.51.100.0/24 or 203.0.113.0/24 (RFC 5737), is reserved for examples and routes nowhere on the real internet
- **A public address** belongs to someone. Lookup tools tell you who registered it, where it is hosted and whether other defenders have reported it

Your lab's C2 uses a documentation address on purpose, so it can never reach anything real. In a real case you would look the public address up in threat intelligence, as you did with hashes in Week 2.

```check
prompt: A task connects to 203.0.113.91. What kind of address is that?
level: 2
* A documentation address that routes nowhere on the real internet :: 203.0.113.0/24 is one of the three ranges RFC 5737 reserves for examples.
A private address inside the firm :: Private ranges are 10.x, 172.16–31.x and 192.168.x.
A public address that needs a threat intelligence lookup :: In a real case, yes. This range is reserved, so it cannot belong to anyone.
why: Knowing the reserved ranges stops you chasing addresses that can never be real, and tells you when an exercise is deliberately safe.
```

### Why the Edge Matters

Every C2 channel has to cross the edge of the network, and that is where defenders have the most control. Outbound firewall rules, web proxies and DNS filtering all sit there, and each one can see and stop a channel. That is the reason a firm that allows "anything out" makes C2 easy, and a firm that allows only what it needs makes C2 stand out.

```check
prompt: Which outbound policy makes C2 hardest for an attacker?
level: 2
* Only allow the destinations and ports the business needs :: An implant calling anywhere else is blocked, and the attempt itself becomes an alert.
Allow everything out, block everything in :: That stops inbound attacks, but C2 calls out, so it walks straight through.
Block only known-bad addresses :: Attackers change addresses easily. A list of bad ones is always behind.
why: C2 depends on being allowed out. The tighter the outbound policy, the fewer places it can hide.
```
