```predict
prompt: Of the three failures, which one usually reaches the help desk first?
* A lockout :: When people can't work, they notice straight away and call.
A leak :: A leak usually goes unnoticed, because nothing is missing and every system says it's healthy.
A lie :: A quiet change looks normal, so it can sit for weeks until the numbers stop matching.
why: An availability failure is the most visible of the three, which is why it so often lands first in your queue.
```

### Availability

Availability means that systems and data are there when the people who need them go to use them. When it fails:

<ul>
<li>Nothing has leaked, and nothing has changed</li>
<li>The data is still intact and still private</li>
<li>The work itself has stopped, which is why we call this failure a <strong>lockout</strong></li>
</ul>

It's also the most visible of the three, and usually the first to land in your queue, because the people affected notice straight away.

Availability matters most where being unreachable is the harm in itself, such as:

- email
- the time clock
- the VPN
- a payment page at checkout

A payment page that won't load loses money for every minute it stays down, and a time clock that's unreachable at shift change leaves someone fixing payroll by hand later.

**Controls:** backups, redundancy and patching.

- **Backups** let you rebuild after something is lost.
- **Redundancy** keeps a second path open when the first one fails.
- **Patching** closes the defects that could otherwise be used to knock a service over.

You need all three because a service can go down for more than one reason:

<ul>
<li>Hardware fails</li>
<li>A change goes wrong</li>
<li>Someone attacks it on purpose</li>
</ul>

That last case has a name you'll hear often, a **distributed denial of service** (DDoS) attack:

<ul>
<li>It floods a service with more requests than it can answer</li>
<li>Real users can't get through</li>
<li>Nothing is stolen, and nothing is changed</li>
</ul>

It's a useful reminder that an incident doesn't have to involve data leaving the building.

```match
prompt: Which availability control would get PurveX working again?
level: 2
Backups = Ransomware encrypted every file on the Finance share
Redundancy = The office's main internet link went down at 9 AM
Patching = A published flaw lets anyone crash the VPN with one request
```

```sort
prompt: Monday's queue at PurveX. A leak, a lie or a lockout?
level: 2
Confidentiality: The Wealth Management client export is sitting in the Operations share | Sam's password was pasted into a team chat
Integrity: A wire approval's account number changed overnight | A firewall rule was quietly edited to allow Remote Desktop
Availability: Nobody can open the file shares this morning | The time clock is down at shift change
```

<div class="pv-ref">
<p class="pv-ref__term">Availability</p>
<dl>
<dt>Is</dt><dd>The right people can reach it when they need it</dd><dt>Fails when</dt><dd>Access is blocked or the system is down</dd><dt>In the lab</dt><dd>A firewall rule left on, blocking SMB to a whole floor</dd><dt>Control</dt><dd>Redundancy, backups, and undoing temporary changes</dd></dl>
</div>
