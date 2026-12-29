```predict
prompt: Any signed-in domain user can ask the domain controller for a ticket to use a service. Why could that be dangerous?
* Part of the ticket is protected with the service account's password, so it can be cracked offline :: The attacker takes the ticket away and guesses at it on their own machine, where no lockout and no log can see them.
Because asking for the ticket signs the requester in as that service account :: Requesting a service ticket is just how Kerberos works for any resource access, and it never authenticates the requester as the service. The danger lives entirely in what can be done with the ticket's crackable portion afterward.
why: Kerberoasting abuses a normal Kerberos request. The danger is not the request, but what can be done with the ticket afterwards, out of sight.
```

### Kerberoasting
<!-- art: lock -->

Active Directory uses Kerberos for sign-ins, and you met the basics in Phase 1. When a user wants to use a service, such as a reporting server, they ask the domain controller for a service ticket. That service is identified by a **Service Principal Name (SPN)**, which is registered on the service account that runs it.

Here is the weakness. Part of every service ticket is encrypted with a key made from the service account's password, and any signed-in user can ask for one. An attacker with any ordinary account requests tickets for every SPN in the domain, takes them away, and tries passwords against them on their own hardware. Nothing on the network sees the guessing, so there are no failed sign-ins and no lockouts.

That is why **Kerberoasting** (T1558.003) is so common after an attacker gets their first account:

- **It needs only one ordinary account**, the kind a sprayed password gives them
- **The request looks like normal use**, so it rarely raises an alert
- **Service accounts often have old, never-changing passwords**, and many hold high privileges

### RC4 and Why It Matters

The ticket's encryption type decides how fast it can be cracked. Older Kerberos encryption, **RC4**, is far quicker to guess against than AES, so attackers ask for RC4 tickets wherever the account allows it. Accounts set up years ago, or set to RC4 for compatibility, hand those tickets over.

Each service ticket the domain controller issues is recorded as **event 4769**, "A Kerberos service ticket was requested", and the event shows the encryption type as a code:

| Ticket Encryption Type | Meaning |
| :---- | :---- |
| 0x12 | AES256, the modern default |
| 0x11 | AES128 |
| 0x17 | RC4, the type Kerberoasting wants |

So the shape to watch for is a 4769 with 0x17 for a service account, especially many of them from one user in a short time. One RC4 request can be an old application. Dozens across different services from one account is someone collecting tickets to crack.

<div class="pv-ref">
<p class="pv-ref__term">Event 4769 · A Kerberos service ticket was requested</p>
<dl>
<dt>Lives in</dt><dd>Security log on the domain controller</dd>
<dt>Read</dt><dd>Account Name (who asked) · Service Name · Ticket Encryption Type</dd>
<dt>Normal</dt><dd>0x12 for nearly everything</dd>
<dt>Not normal</dt><dd>0x17 for a user service account · many services requested by one user</dd>
<dt>Fix</dt><dd>AES only · long random passwords · managed service accounts · retire unused SPNs</dd>
</dl>
</div>

```check
prompt: A 4769 shows Ticket Encryption Type 0x17 for svc-reports. What does that tell you?
level: 2
* The ticket was issued with RC4, which is fast to crack offline :: The account allows RC4, so anyone who requests its ticket gets the weak kind.
The service account was signed in to :: A 4769 records a ticket request, not a sign-in as the service account.
The request failed :: A failed request would show a failure code. This ticket was issued.
why: 0x17 is RC4. On a service account, that is the condition that makes Kerberoasting practical, whether or not anyone has tried it yet.
```

### Closing the Gap

Kerberoasting works because of how a service account is set up, so the fixes are to the account rather than to the network:

- **Allow AES only**, so tickets are slow to crack
- **Use a long, random password**, or a group Managed Service Account, whose password Windows rotates itself
- **Retire what is not used**, by disabling the account and removing its SPN, so there is no ticket to request

The last one is the cleanest of all. Nothing can be Kerberoasted that has no SPN, and old service accounts left behind after a migration are exactly the ones nobody watches.

```check
prompt: svc-reports ran a reporting job that moved to a new server months ago. It still has an SPN and allows RC4. What is the best fix?
level: 2
* Disable the account and remove its SPN :: Nothing uses it, so retiring it removes the ticket entirely.
Change its password to something longer :: That helps, but an unused account with an SPN is still a target nobody needs.
Delete the account straight away :: Disabling first keeps the record for any investigation and lets you reverse it if something breaks.
why: An unused service account is all risk and no value. Disabling it and removing its SPN closes the gap without destroying the evidence.
```
