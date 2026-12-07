```predict
prompt: Sam's laptop reboots after an overnight update and asks for a 48-digit BitLocker recovery key. Is the laptop broken?
* No, encryption is doing its job :: The key lives in the TPM, which held it back when the update changed how the machine starts. The data is all still there.
Yes, the drive is corrupted :: Nothing is damaged. The files are intact, just locked until the right key is entered.
why: Encryption turns data unreadable without the key. A recovery prompt is the system protecting the drive, not failing.
```

### Encryption and Keys

**The ticket:** Sam Whitfield's laptop restarted for an update overnight. Now a blue screen says **BitLocker recovery** and asks for a 48-digit key. "Is my laptop broken?"

Tell Sam early that nothing is broken, because that settles the rest of the call. Encryption uses a key to turn data into something that looks random to anyone without that key. When encryption is working:

<ul>
<li>The data is still all there, just unreadable</li>
<li>The right key turns it back into the original, byte for byte</li>
<li>A key that is even one character off doesn't get close, it fails outright</li>
</ul>

| Encrypted note | Key tried | What comes out |
|---|---|---|
| `U2FsdGVkX1+q3…` | `Tide-Lamp-42` | Fee schedule v3 is approved. |
| `U2FsdGVkX1+q3…` | `Tide-Lamp-41` | Nothing. Decryption fails. |

Encrypted data is only as safe as its key, which is why attackers almost always go after the key rather than the mathematics.

**Two kinds:** symmetric and asymmetric.

- **Symmetric encryption** uses one shared key to lock and unlock. It is fast, so it carries bulk data. **AES** is the standard behind BitLocker and most VPNs.
- **Asymmetric encryption** uses a key pair. The public key can go to anybody and the private key never leaves its owner. It is slow, so it agrees keys and signs files instead of carrying data.

HTTPS uses both, which is the part people usually miss:

<ul>
<li>The browser and the site use their key pairs to agree on a fresh AES key for the session</li>
<li>That shared key then protects everything sent afterwards</li>
</ul>

```match
prompt: Which kind of encryption is doing the work in each case?
level: 2
Symmetric = BitLocker locking every file on Sam's drive with one key
Asymmetric = A vendor signing an installer to prove they published it
Both together = Your browser agreeing a key with a site, then protecting the whole session
```

### The recovery key call

BitLocker keeps the drive's key in the laptop's TPM, a security chip that only releases it when the startup looks the same as last time. The overnight firmware update changed the startup, so the TPM held the key back and BitLocker asked for the recovery key IT saved when the drive was encrypted. That key unlocks every file, so it goes to the right person only:

1. **Verify the caller** with a callback to the number on file.
2. **Match the Key ID** on Sam's screen to the key stored for that laptop in Active Directory or Microsoft Entra ID.
3. **Read out the 48 digits** once both checks pass.
4. **Document** who called, how you verified them and the Key ID.

**Escalate** if the caller can't be verified, wants a key for someone else's laptop, or several laptops hit recovery at once. One machine is a firmware update, a fleet of them is worth investigating.

### Where it fails, and what it doesn't cover

When encrypted data leaks, look for a setup mistake rather than broken mathematics:

- **The key sits next to the data,** so the same breach steals both.
- **The same input gives the same output,** so people who share a password share an encrypted value.
- **Clues sit beside the encrypted value,** like plain-text password hints in the next column.

| Data is | Example | Protected by |
|---|---|---|
| At rest | A laptop's drive | BitLocker |
| In transit | Signing in to a web portal | HTTPS, VPN |
| In use | A file open in an app | Access control and endpoint security |

Once Sam signs in, the drive is unlocked, so malware running as Sam reads files the same way Sam does. BitLocker protects a lost or stolen laptop, not one that's already unlocked.

```match
prompt: Which protection covers each situation?
level: 2
BitLocker = Sam's laptop is stolen from a parked car
HTTPS or a VPN = Jordan signs in to the bank portal on hotel Wi-Fi
Access control and endpoint security = Malware runs while Sam is signed in
```

```check
prompt: A caller says they're Morgan Lee, traveling and locked out by BitLocker, and wants the recovery key sent to a personal email address. What do you do?
level: 2
* Verify with a callback to the number on file, match the Key ID, and read the key out only on that call :: The key unlocks every file, so it travels only over a channel you've verified.
Email it to the personal address so Morgan can get back to work :: A new channel plus urgency is exactly how attackers talk their way past disk encryption.
Tell Morgan the drive can't be recovered :: The key is stored for exactly this, so there is no need to wipe anything.
why: Travel, urgency and a new channel are the pressure pattern to notice. Document the call and escalate if they push back.
```

<div class="pv-ref">
<p class="pv-ref__term">Encryption</p>
<dl>
<dt>Is</dt><dd>Scrambling data so only a key can read it</dd><dt>Reversible</dt><dd>Yes, with the key · useless to anyone without it</dd><dt>Watch</dt><dd>A key stored next to the data protects nothing</dd><dt>Use</dt><dd>Keeping data secret at rest and in transit</dd></dl>
</div>
