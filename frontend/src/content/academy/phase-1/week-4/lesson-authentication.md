```predict
prompt: A login is protected by a password plus a security question. Is that multi-factor authentication?
* No, both are things you know :: MFA needs proof from two different kinds: something you know, have or are. A password and a security question are both the first kind.
Yes, that is two factors :: Two secrets of the same kind is not two factors. A leaked password and a guessable question fall together.
why: MFA means two different categories of proof. Two things you know is still one factor, which is how Colonial Pipeline was breached through a password alone.
```

### Authentication

Authentication proves who you are, and says nothing about what you may do. It matters because every permission granted afterwards assumes this first step was right. When it fails:

<ul>
<li>Someone else is signed in as a real person, with all their access</li>
<li>Nothing looks wrong, because every action comes from a valid account</li>
</ul>

### Factors
<!-- art: mfa -->

| Factor | Examples |
|---|---|
| Something you know | Password, PIN |
| Something you have | Authenticator app, security key, smart card |
| Something you are | Fingerprint, face |

**MFA** needs proof from two different rows. A password plus a security question isn't MFA, since both are things you know. It matters because passwords leak constantly, which is how attackers got into Colonial Pipeline in 2021 through a VPN account with no second factor.

```sort
prompt: Which kind of factor is each one?
level: 1
Something you know: A password | A PIN
Something you have: A phone with an authenticator app | A security key | A smart card
Something you are: A fingerprint | Your face
```

**MFA from weakest to strongest:**

1. **Text or voice codes,** open to phishing and SIM swapping.
2. **App codes,** which a fake sign-in page can capture and replay in seconds.
3. **Push approval,** open to **MFA fatigue**, where prompts keep coming until someone approves one.
4. **Push with number matching,** so a blind approval fails.
5. **Security keys and passkeys,** which check the real site address. These are **phishing-resistant**.

### Account states

| State | Meaning | Typical cause |
|---|---|---|
| Locked out | Too many wrong passwords | A device on an old password, or someone guessing |
| Disabled | An administrator turned it off | The person left, or an investigation |
| Password expired | Policy wants a new one | Normal |

Don't re-enable a disabled account just because someone asks. Find out who disabled it and why first.

```sort
prompt: Calls from this morning. Which account state is each person in?
level: 2
Locked out: Riley mistyped their password five times in a row | Someone tried 40 passwords against jamie.torres in an hour
Disabled: Kai's contract ended on Friday and IT turned the account off | The account is frozen while Compliance investigates
Password expired: Taylor's password reached the end of its allowed age
```

### Resets

On a reset call you are the authentication system, which is exactly why attackers target it. MGM Resorts was reportedly breached in 2023 by talking the help desk into an MFA reset.

1. **Verify** with a callback to the number on file, since caller ID can be spoofed.
2. **Treat an MFA change** as at least as sensitive as a password reset.
3. **Don't skip steps** for urgency or seniority.
4. **Document** the caller, how you verified and what changed.

**MFA prompts the user didn't start** mean someone already has the password. Tell them to deny every prompt, then reset the password, end their active sessions and escalate. Ending sessions matters because a reset leaves the attacker's open session untouched.

### After sign-in

The system then issues a **session token**, usually a cookie, that stands in for the password on every request. A stolen token skips both the password and MFA. In a Windows domain, **Kerberos** tickets play the same role.

### Reading sign-in events

**4624** is a successful sign-in, and its logon type says how:

| Logon type | Meaning |
|---|---|
| 2 | At the keyboard |
| 3 | Over the network |
| 10 | Remote Desktop |

**4625** is a failed one. Its Sub Status gives the reason:

- **0xC000006A** is a wrong password for a real account.
- **0xC0000064** is a username that doesn't exist, a sign someone is guessing names.

```check
prompt: A caller says they're Jordan Ellis from Finance and needs MFA moved to a new phone before a board meeting in ten minutes. Caller ID shows Jordan's name. What do you do?
level: 2
* Call back on the number on file before touching the MFA :: Caller ID can be spoofed, so Jordan's name on the screen proves nothing.
Make the change, since caller ID confirms it's Jordan :: Caller ID is easy to fake, and the deadline is the pressure that makes people skip the check.
Refuse and close the ticket :: Jordan may be genuine. Verify, don't refuse.
why: The ten-minute deadline is the detail that should slow you down. Pressure to skip a step is the most common social engineering move.
```

<div class="pv-ref">
<p class="pv-ref__term">Authentication and MFA</p>
<dl>
<dt>Is</dt><dd>Proving who you are</dd><dt>Factors</dt><dd>Something you know, have, or are</dd><dt>Hardest to phish</dt><dd>A hardware key or passkey, then number-matching, then codes</dd><dt>Weakest</dt><dd>A password alone · a long one still falls to a phishing page</dd></dl>
</div>
