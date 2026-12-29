```predict
prompt: The firm locks an account after five wrong passwords. An attacker wants to try "Winter2026!" against everyone without locking anyone out. What do they do?
* Try that one password once against every account :: One wrong guess per account never reaches the lockout threshold.
Try many passwords against one account, slowly :: That still adds up to a lockout on that account eventually.
why: Lockout counts failures per account. Spraying spreads the guesses across accounts so no single one ever reaches the limit.
```

### Password Attacks
<!-- art: keys -->

Password attacks against Active Directory come in a few shapes, and the shape is what you read in the log. ATT&CK files all of them under **Brute Force** (T1110), with a sub-technique for each:

| Attack | What the attacker does | In the log |
| :---- | :---- | :---- |
| Guessing (T1110.001) | Many passwords against one account | Many 4625s for one name, often ending in a lockout |
| Spraying (T1110.003) | One or two common passwords against many accounts | One or two 4625s for each of many names, from one source |
| Credential stuffing (T1110.004) | Username and password pairs leaked from other sites | Scattered failures, with successes for people who reused a password |

Guessing is the loud one, because lockout policies exist to stop it. **Spraying** is the one to worry about, because it is designed to stay under the lockout limit, and it only needs one person in the firm to have chosen the password being sprayed.

```match
prompt: Match each pattern in the log to the attack.
level: 2
Twenty failures for one account, then a lockout = Guessing
One failure each for thirty accounts, from one source = Spraying
Failures and a few successes, each for a different account, from many sources = Credential stuffing
```

### Lockouts in the Log

When an account reaches the lockout threshold, the domain controller writes **event 4740**, "A user account was locked out". The event names the account and the computer the attempts came from, so it is often the first alert a help desk sees. It shows up in a ticket as "I'm locked out", which is why help desk and SOC work meet here.

After a lockout, later attempts still fail, but with a different reason. Instead of a Sub Status of 0xC000006A, wrong password, the Status field reads 0xC0000234, account locked, which tells you the attempts carried on after the lock. A real person usually stops and calls the help desk. An automated tool keeps going.

<div class="pv-ref">
<p class="pv-ref__term">Event 4740 · A user account was locked out</p>
<dl>
<dt>Lives in</dt><dd>Security log on the domain controller</dd>
<dt>Names</dt><dd>Target Account Name · Caller Computer Name</dd>
<dt>Normal</dt><dd>One account, a single lockout, the user calls the desk</dd>
<dt>Not normal</dt><dd>Attempts continuing with 0xC0000234 · several accounts locking at once</dd>
<dt>Check</dt><dd><code>Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740}</code></dd>
</dl>
</div>

```check
prompt: An account is locked out, and the log shows three more failures for it afterwards, all with Status 0xC0000234, a second apart. What does that suggest?
level: 2
* An automated tool kept trying after the lock :: A person would stop and call. A script carries on, a second apart.
The user was typing very fast :: Three attempts a second apart, after a lockout, is not a person retrying.
The lockout policy is broken :: The policy worked. The account locked and stayed locked.
why: What happens after the lockout separates a frustrated user from a tool. Continuing attempts are a strong sign of automation.
```

### The Success That Matters

Failures tell you someone is trying. The question a case turns on is whether any attempt worked, so once you have the shape of an attack, you look for a **4624**, "An account was successfully logged on", that fits it:

- **Same source** as the failures
- **An account from the targeted list**, or a service account nobody watches
- **Shortly after the failures**, or at an hour nobody is working

Then you check the account's normal before deciding, exactly as the last lesson said. A success that matches an attack and has no innocent explanation is Exploitation, and it gets escalated straight away.

```check
prompt: After a spray against thirty accounts, one of the thirty signs in successfully from the same source four minutes later. What do you do?
level: 2
* Escalate now, and ask for that account's password to be reset and its sessions ended :: A sprayed password worked. The attacker is in as that person.
Wait to see whether more accounts succeed :: Every minute you wait, the attacker is using the account.
Close it, because the other twenty-nine failed :: One success is all the attacker needed.
why: The spray only needed one person to have the sprayed password. Once a success lines up with the attack, it is a compromise, and speed matters more than completeness.
```
