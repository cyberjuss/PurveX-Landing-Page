```predict
prompt: A workstation at 192.168.1.25/24 can reach the printer beside it but nothing on the internet. Where do you look first?
* The default gateway :: Same-subnet devices are reachable, so the local network is fine. Reaching nothing beyond it points at a missing or wrong gateway.
The workstation's own IP address :: It can reach its neighbour, so its address and mask are working. The break is at the exit, not the host.
why: "Some things work and some don't" is the signature of a gateway problem: local traffic succeeds, anything off-subnet fails.
```

### IP Addresses and Subnets

An IP address tells you more than where a device lives. Read it right and it tells you:

<ul>
<li>Which machines the device can reach directly</li>
<li>Whether a conversation stays inside the building</li>
<li>Very often, why a healthy-looking computer can't reach anything</li>
</ul>

A large share of "the network is down" tickets come down to one of the ideas in this lesson.

### Reading an address

An IPv4 address like `192.168.1.25` is four **octets**, each from 0 to 255, so a 256 means a typo. Every address has two parts, like a street address:

- **Network part** is which street the device is on.
- **Host part** is which house on that street.

The **subnet mask** says where one ends and the other begins. In `255.255.255.0`, each 255 marks a network octet and the 0 marks the host:

<div style="display:grid;grid-template-columns:repeat(4, auto);gap:2px 0.5rem;align-items:end;font-family:var(--font-mono, ui-monospace, monospace);margin:1rem 0 0.3rem;">
<span style="font-size:1.3em;font-weight:700;color:var(--rd-accent);">192.</span>
<span style="font-size:1.3em;font-weight:700;color:var(--rd-accent);">168.</span>
<span style="font-size:1.3em;font-weight:700;color:var(--rd-accent);">1.</span>
<span style="font-size:1.3em;font-weight:700;color:var(--rd-ink-3, #94a3b8);">25</span>
<span style="font-size:0.85em;color:var(--rd-accent);">255.</span>
<span style="font-size:0.85em;color:var(--rd-accent);">255.</span>
<span style="font-size:0.85em;color:var(--rd-accent);">255.</span>
<span style="font-size:0.85em;color:var(--rd-ink-3, #94a3b8);">0</span>
<span style="grid-column:1 / span 3;font-size:0.72em;text-transform:uppercase;letter-spacing:0.05em;color:var(--rd-accent);">network</span>
<span style="font-size:0.72em;text-transform:uppercase;letter-spacing:0.05em;color:var(--rd-ink-3, #94a3b8);">host</span>
</div>

**CIDR notation** writes the same mask as the number of network bits after a slash, so this address is `192.168.1.25/24`.

| Prefix | Subnet mask | Usable hosts |
| :---- | :---- | :---- |
| /16 | 255.255.0.0 | 65,534 |
| /24 | 255.255.255.0 | 254 |
| /26 | 255.255.255.192 | 62 |
| /30 | 255.255.255.252 | 2 |

Every bit added to the prefix halves the subnet, and the usable count is always two short, because two addresses are reserved:

<div style="display:flex;gap:2px;margin:1rem 0;font-family:var(--font-mono, ui-monospace, monospace);font-size:0.8em;text-align:center;">
<span style="flex:0 0 72px;padding:0.5rem 0.2rem;background:color-mix(in srgb, var(--rd-bad, #dc2626) 14%, transparent);border-bottom:3px solid var(--rd-bad, #dc2626);">.0<br><span style="font-size:0.82em;text-transform:uppercase;letter-spacing:0.04em;">network</span></span>
<span style="flex:1;padding:0.5rem 0.2rem;background:color-mix(in srgb, var(--rd-good, #16a34a) 10%, transparent);border-bottom:3px solid var(--rd-good, #16a34a);">.1 – .254<br><span style="font-size:0.82em;text-transform:uppercase;letter-spacing:0.04em;">usable hosts</span></span>
<span style="flex:0 0 72px;padding:0.5rem 0.2rem;background:color-mix(in srgb, var(--rd-bad, #dc2626) 14%, transparent);border-bottom:3px solid var(--rd-bad, #dc2626);">.255<br><span style="font-size:0.82em;text-transform:uppercase;letter-spacing:0.04em;">broadcast</span></span>
</div>

### Same subnet or not

Devices on the same subnet talk directly. Anything else goes through the **default gateway**, the router that connects the subnet to everything beyond it. For a workstation at `192.168.1.25/24`:

<ul>
<li><code>192.168.1.200</code> shares <code>192.168.1</code>, so it's reached directly</li>
<li><code>192.168.2.25</code> has a different third octet, so it goes through the gateway</li>
</ul>

Prefixes past `/24` split the last octet itself, which catches people out. A `/26` makes four blocks of 64, so `10.0.0.70/26` and `10.0.0.130/26` are on different subnets:

<div style="display:flex;gap:2px;margin:1rem 0;font-family:var(--font-mono, ui-monospace, monospace);font-size:0.8em;text-align:center;">
<span style="flex:1;padding:0.5rem 0.2rem;background:color-mix(in srgb, var(--rd-accent) 14%, transparent);border-bottom:3px solid var(--rd-accent);">.0 – .63</span>
<span style="flex:1;padding:0.5rem 0.2rem;background:color-mix(in srgb, var(--rd-good, #16a34a) 14%, transparent);border-bottom:3px solid var(--rd-good, #16a34a);">.64 – .127</span>
<span style="flex:1;padding:0.5rem 0.2rem;background:color-mix(in srgb, var(--rd-warn, #d97706) 14%, transparent);border-bottom:3px solid var(--rd-warn, #d97706);">.128 – .191</span>
<span style="flex:1;padding:0.5rem 0.2rem;background:color-mix(in srgb, var(--rd-bad, #dc2626) 14%, transparent);border-bottom:3px solid var(--rd-bad, #dc2626);">.192 – .255</span>
</div>

**The pattern to recognize:** a missing or wrong gateway lets a computer reach printers on its own subnet but nothing beyond it. "Some things work and some don't" means check the gateway first.

```sort
prompt: A workstation is at 10.40.8.25/24. Which addresses can it reach directly, and which go through its default gateway?
level: 3
Same subnet: 10.40.8.1 | 10.40.8.200 | 10.40.8.254
Through the gateway: 10.40.9.25 | 10.41.8.25 | 8.8.8.8
```

### Private and public addresses

Three ranges are reserved for private networks and are never carried on the internet:

- **10.0.0.0/8** is every address starting with 10.
- **172.16.0.0/12** runs from 172.16 to 172.31.
- **192.168.0.0/16** is every address starting with 192.168.

A router or firewall swaps a private address for a public one on the way out, which is **NAT**:

<div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;margin:1rem 0 0.3rem;font-family:var(--font-mono, ui-monospace, monospace);font-size:0.95em;">
<span style="padding:0.5rem 0.9rem;border-radius:10px;background:color-mix(in srgb, var(--rd-accent) 8%, var(--rd-surface));box-shadow:0 1px 2px rgba(16,25,46,0.04), 0 14px 32px -26px rgba(16,25,46,0.18);">192.168.1.25</span>
<span aria-hidden style="color:var(--rd-ink-3, #94a3b8);">→ NAT →</span>
<span style="padding:0.5rem 0.9rem;border-radius:10px;background:color-mix(in srgb, var(--rd-good, #16a34a) 8%, var(--rd-surface));box-shadow:0 1px 2px rgba(16,25,46,0.04), 0 14px 32px -26px rgba(16,25,46,0.18);">203.0.113.9</span>
</div>
<p style="font-size:0.8em;color:var(--rd-ink-3, #94a3b8);margin:0 0 1.25rem;">The private address never leaves the building. Only its public stand-in does.</p>

Two more to recognize on sight: `127.0.0.1` always means this machine itself, and an address starting with `169.254` means the device asked DHCP for an address and nobody answered.

```sort
prompt: Private or public? Watch the edges of each range.
level: 1
Private: 10.20.30.40 | 172.16.5.9 | 172.31.200.1 | 192.168.0.12
Public: 8.8.8.8 | 11.0.0.1 | 172.32.0.5 | 192.169.1.1
```

### Where to read it

`ipconfig /all` shows all of this, adapter by adapter. When a computer can't reach something, work down the output:

1. **A real address?** 169.254 means DHCP failed.
2. **The right mask and gateway?** A wrong gateway strands it on its own subnet.
3. **The right DNS server?** Reaching addresses but not names means DNS, which is also why a workstation can't join the domain until its DNS points at the domain controller.

```match
prompt: Match each prefix to its mask and the number of hosts it can hold.
level: 2
/24 = 255.255.255.0, with 254 usable hosts
/16 = 255.255.0.0, with 65,534 usable hosts
/26 = 255.255.255.192, with 62 usable hosts
/30 = 255.255.255.252, with 2 usable hosts
```

<div class="pv-ref">
<p class="pv-ref__term">IP addressing</p>
<dl>
<dt>IPv4</dt><dd>Four numbers like 10.250.40.10 · a network part and a host part</dd><dt>Subnet / CIDR</dt><dd>A /24 means the first three numbers are the network</dd><dt>Private</dt><dd>Ranges 10.x, 172.16-31.x and 192.168.x, inside the firm</dd><dt>Check</dt><dd><code>ipconfig</code> on Windows, <code>ip a</code> on Linux</dd></dl>
</div>
