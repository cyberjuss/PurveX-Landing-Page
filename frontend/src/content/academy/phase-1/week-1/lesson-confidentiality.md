```predict
prompt: A payroll file is emailed to the wrong team by mistake. The original is untouched and still opens for everyone. What failed?
* Confidentiality :: Someone who should not have a copy now has one, though nothing was lost or changed.
Integrity :: The file was not changed. It is the same file it always was.
Availability :: Nobody is locked out. The file still opens for the people who should have it.
why: Confidentiality fails as a leak. The data is still there, it has just been seen by someone who should not see it.
```

### Confidentiality

Confidentiality means that only the people who are allowed to see a piece of information can see it. When confidentiality fails:

<ul>
<li>The data usually hasn't gone anywhere. It's still sitting exactly where it was</li>
<li>Someone who was never supposed to have a copy now has one, which is why we call this failure a <strong>leak</strong></li>
<li>Nothing is missing, so every system keeps reporting that it's healthy, and a leak can run for a long time before anyone notices</li>
</ul>

Confidentiality matters most for information where simply seeing it does the damage, such as:

- passwords
- salaries
- Social Security numbers
- medical records
- unreleased deals

What sets this apart from the other two failures is that you can't undo it. You can bring a crashed system back online, and you can correct data that was altered. But once a secret has been read, it stays read.

**Controls:** authentication, access control and encryption.

- **Authentication** establishes who somebody is.
- **Access control** decides what that person is allowed to reach.
- **Encryption** makes the data unreadable to anyone who gets hold of it some other way.

Each of these covers a gap the other two leave open, which is why you use all three together. Watch encryption in particular:

<ul>
<li>It's the one people most often assume is switched on when it isn't</li>
<li>Unencrypted traffic can be read by anyone on the network path between the two ends</li>
<li>So when a colleague asks whether it's safe to send something through a system, the real question is whether that traffic is encrypted while it travels</li>
</ul>

<div class="ax-gallery">
<figure><img src="/academy-img/padlock-circuit.png" alt="A padlock over a circuit board" loading="lazy" referrerpolicy="no-referrer"><figcaption>Encryption keeps data unreadable to anyone who gets hold of it another way.</figcaption></figure>
<figure><img src="/academy-img/https-padlock.jpg" alt="A browser address bar showing HTTPS and a padlock" loading="lazy" referrerpolicy="no-referrer"><figcaption>The browser padlock marks a connection that is encrypted in transit.</figcaption></figure>
</div>

```check
prompt: A laptop is stolen from a car. Its drive isn't encrypted, and nothing on the network changed. What failed, and which control would have helped?
level: 2
* Confidentiality, and encryption would have kept the files unreadable :: The thief can read every file, and encryption covers data someone gets hold of some other way.
Integrity, and an audit log would have caught it :: Nothing was changed. The problem is who can now read the files.
Availability, and a backup would have fixed it :: A backup gets the files back for their owner, but it does nothing about the thief reading them.
why: Nothing done after the theft can take back what was read, so confidentiality controls only help if they're in place beforehand.
```

```match
prompt: Which control would have stopped each of these?
level: 1
Authentication = Someone signed in as Sam Whitfield with a guessed password
Access control = Riley in Operations could open the Wealth Management client list
Encryption = Jordan's spreadsheet was read off the hotel Wi-Fi as it was sent
```

<div class="pv-ref">
<p class="pv-ref__term">Confidentiality</p>
<dl>
<dt>Is</dt><dd>Only the right people can read the data</dd><dt>Fails when</dt><dd>Data is exposed to someone with no need for it</dd><dt>In the lab</dt><dd>A client list readable in the Operations share</dd><dt>Control</dt><dd>Least-privilege access, and encryption at rest and in transit</dd></dl>
</div>
