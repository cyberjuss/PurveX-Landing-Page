```predict
prompt: A breached vendor's password table is online. Two of your staff show the exact same value in the password column. What does that tell you?
* They share a password and it was stored without a salt :: A salt makes identical passwords store as different values. Without one, cracking that value breaks both accounts.
Nothing, the values are encrypted :: Matching values point to a fast, unsalted hash, the weakest storage, not encryption.
That the two accounts belong to one person :: Two people with the same password produce the same unsalted hash. It says nothing about who owns them.
why: How a breached company stored passwords matters more than the breach's size. Identical stored values reveal reuse and weak storage at once.
```

### Storing Passwords

**The ticket:** a vendor several PurveX staff used was breached, and its user table is online. Alex Rivera asks: "How bad is this for us, and what do we do first?"

A password system never needs to know your password, only to recognize it when you type it again. So it stores a value calculated from the password and compares at sign-in. Good storage has two jobs:

<ul>
<li>Two people with the same password must end up with different stored values, or the table shows who shares a password</li>
<li>The calculation must be slow, because an attacker with a copy of the table can guess as often as they like</li>
</ul>

### Good storage in one line
<!-- art: salt -->

**A salted, slow hash.** Each half does a different job:

- **Salt** is a random value added per user, so the same password gives different hashes and reuse stays hidden.
- **Slow hash** means Argon2id or bcrypt. One graphics card tries about 22 billion SHA-256 guesses a second, but only about 6,000 against bcrypt at cost 10.

Without both halves, cracking tools work through common passwords across the whole table at once. That's why how a breached company stored passwords matters far more than how big the breach was.

```sort
prompt: A vendor was breached. How exposed are PurveX staff, based on how the vendor stored passwords?
level: 3
Treat as exposed now: Stored Base64-encoded | Encrypted, with the key in the same database | Plain SHA-256 with no salt
Time to respond, reset anyway: Salted bcrypt at cost 12
```

### Why their breach is your problem

People reuse passwords, and attackers know it. **Credential stuffing** means trying leaked email and password pairs on other sign-in pages to see where they still work. It takes no skill. **MFA** is the defense that holds, because with it a correct password alone no longer gets anyone in.

```order
prompt: A vendor was breached. Put your first moves in order.
level: 3
Find out how the passwords were stored
Force resets for affected staff, confirmed exposures first
Turn on MFA for those accounts and watch their sign-ins
```

Two things you never do while you work:

<ul>
<li><strong>Don't test leaked passwords on real accounts.</strong> It looks exactly like credential stuffing and can lock out the people you're protecting</li>
<li><strong>Never email anyone a password.</strong> It puts a working credential on mail servers you don't control</li>
</ul>

### How Windows stores passwords

Active Directory stores an **NT hash**, which is fast and unsalted. An attacker who steals one can sometimes sign in with the hash itself without cracking it, which is called **pass-the-hash**. That's why domain controllers and admin accounts are guarded so tightly.

### What password attacks look like in the logs

| Event ID | Meaning |
|---|---|
| 4625 | Failed sign-in |
| 4624 | Successful sign-in |
| 4740 | Account locked out |

The pattern names the attack:

- **Brute force** is many 4625s on one account.
- **Password spraying** is one or two 4625s across many accounts from the same source.

```check
prompt: A leaked table shows two users with exactly the same value in the password column. What does that tell you?
level: 2
* They chose the same password and it was stored without a salt, so cracking one cracks both :: A salt would have made the two stored values different. Reset both accounts.
The two accounts belong to the same person :: Two people with the same password produce the same unsalted hash. It says nothing about who owns them.
The values are encrypted, so they're safe :: A matching value means a fast, unsalted calculation, which is the weakest kind of storage.
why: Identical values reveal reuse, and one crack unlocks every account that shares it.
```

<div class="pv-ref">
<p class="pv-ref__term">Storing passwords safely</p>
<dl>
<dt>Never</dt><dd>Plain text, or a plain unsalted hash</dd><dt>Salt</dt><dd>A unique random value per password, so equal passwords differ</dd><dt>Slow hash</dt><dd>bcrypt, scrypt or Argon2 · slow on purpose to resist guessing</dd><dt>Signal</dt><dd>Two accounts with the same hash share a password, so no salt</dd></dl>
</div>
