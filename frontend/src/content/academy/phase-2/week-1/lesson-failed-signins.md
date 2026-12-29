```predict
prompt: Two failed sign-ins look identical in the Event Viewer list, same event ID, same time. What tells you one was a made-up username and the other a real account with the wrong password?
* A status code inside the event :: Windows records why each sign-in failed as a code. Wrong name and wrong password have different codes.
The account name field, since a made-up name should stand out :: Windows logs the typed name either way, real or invented, so the field looks identical in both cases. What differs is the status code behind the failure, which is where Windows actually records why it failed.
why: Event 4625 always means "a sign-in failed". The status fields inside say why, and the why is what separates reconnaissance from password guessing.
```

### Reading a Failed Sign-In
<!-- art: badge -->

Every failed sign-in on your domain controller writes **event 4625** to the Security log. The event list only shows the ID and time, so the useful part is inside, in the fields Windows fills in when it records the failure. You will read these fields constantly in this phase, so it is worth learning them once, properly.

These are the fields that matter most:

| Field | What it tells you |
| :---- | :---- |
| Account Name (under Account For Which Logon Failed) | The name someone tried |
| Logon Type | How they tried to sign in: 2 at the keyboard, 3 over the network, 10 by Remote Desktop |
| Status and Sub Status | Why it failed |
| Workstation Name and Source Network Address | Where the attempt came from |

Most of the investigation lives in the **Sub Status** code. The Status field usually just says "the sign-in failed" in general terms, while the Sub Status gives the specific reason.

### The Status Codes Worth Knowing

You will not need to memorize every code Windows can produce. A handful cover almost everything you will see, and each one points at a different kind of activity:

| Code | Meaning | What it usually suggests |
| :---- | :---- | :---- |
| 0xC0000064 | The username does not exist | Someone testing which names are real |
| 0xC000006A | The username exists, the password is wrong | A typo, or guessing against a known account |
| 0xC0000234 | The account is locked out | Attempts continuing after a lockout |
| 0xC0000072 | The account is disabled | Someone trying an account that was switched off |
| 0xC0000071 | The password has expired | Usually a user, not an attacker |

Notice what these codes let you do. A row of 0xC0000064 failures means the attacker does not yet know who works here, while a row of 0xC000006A failures means they do and are now guessing passwords. The first is reconnaissance and the second is an attempt to get in.

<div class="pv-ref">
<p class="pv-ref__term">Event 4625 · An account failed to log on</p>
<dl>
<dt>Lives in</dt><dd>Security log on the domain controller</dd>
<dt>Normal</dt><dd>A few scattered 0xC000006A failures from people mistyping</dd>
<dt>Not normal</dt><dd>Many names from one source · names nobody has · failures every few seconds</dd>
<dt>Check</dt><dd><code>Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625}</code></dd>
</dl>
</div>

```match
prompt: Match each Sub Status code to what it means.
level: 1
0xC0000064 = The username does not exist
0xC000006A = The account exists but the password is wrong
0xC0000234 = The account is locked out
0xC0000072 = The account is disabled
```

### What Normal Looks Like

Before you call anything suspicious, it helps to know what an ordinary week of failures looks like at a firm like PurveX. People mistype passwords, especially on Monday mornings and after a password change, so a handful of 0xC000006A failures spread across different staff is normal. Those failures are usually followed within a minute by a success from the same person.

What breaks that pattern is shape rather than volume:

- **Many different names from one source** in a short window
- **Names that are not in the directory at all**
- **Failures with no success afterwards**, because nobody real gave up trying to work

```check
prompt: The log shows 0xC000006A failures for five different real staff accounts, one attempt each, all from one address within a minute. What is this most likely to be?
level: 2
* Password spraying: one likely password tried across many real accounts :: Real names, one try each, one source. That is someone with a username list testing a single password.
Five people mistyping their passwords :: Five people would fail from five different machines at different times, and each would then succeed.
Reconnaissance of which names exist :: These names already exist, which is why the code is 0xC000006A and not 0xC0000064.
why: The Sub Status says the accounts are real, and the shape says one source tried each once. That combination is password spraying, which you will meet properly in Week 4.
```
