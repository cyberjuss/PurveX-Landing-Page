```predict
prompt: A developer says the admin page is safe because its link only shows in the menu for admins. A regular user types the admin address directly instead. If access control is working correctly, what happens?
* The server refuses it, because it checks the role on every request :: Hiding a link changes what a user is invited to do, not what the server does when someone types the address.
The page loads, since only admins can see the link :: If typing the address loads the page, hiding the link was the only thing protecting it, which is no protection at all.
why: Never trust the client. Access control is the server confirming, on every request, that this identity may do this to this item.
```

### Broken Access Control

If authorization is the decision, access control is the enforcement: something has to apply that decision on every request before any data goes back. **Broken access control** is when the server skips that check. When it fails:

<ul>
<li>A user reaches data or actions beyond their permissions</li>
<li>No error appears, because the server simply answered</li>
<li>It sits at the top of the OWASP Top 10 as A01</li>
</ul>

### The rule: never trust the client

Everything the browser sends is in the user's control, from the address and form fields to hidden fields and cookies, and browser tools or a proxy like Burp Suite edit them in seconds. So on every request the server works out from its own records:

1. Who this session belongs to.
2. What role that person has.
3. Whether that role may do this to this item.

<div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.45rem;margin:1rem 0 0.3rem;">
<span style="font-family:var(--font-mono, ui-monospace, monospace);font-size:0.85em;padding:0.45rem 0.7rem;background:color-mix(in srgb, var(--rd-accent) 10%, transparent);">GET /statements?id=10452</span>
<span aria-hidden style="color:var(--rd-ink-3, #94a3b8);">→</span>
<span style="padding:0.45rem 0.7rem;border:1px solid var(--rd-line, rgba(127,127,127,0.25));font-size:0.85em;">Whose session?</span>
<span aria-hidden style="color:var(--rd-ink-3, #94a3b8);">→</span>
<span style="padding:0.45rem 0.7rem;border:1px solid var(--rd-line, rgba(127,127,127,0.25));font-size:0.85em;">What role?</span>
<span aria-hidden style="color:var(--rd-ink-3, #94a3b8);">→</span>
<span style="padding:0.45rem 0.7rem;border:1px solid var(--rd-line, rgba(127,127,127,0.25));font-size:0.85em;">May this role open this item?</span>
</div>
<div style="display:flex;gap:4px;margin:0 0 1rem;font-family:var(--font-mono, ui-monospace, monospace);font-size:0.8em;">
<span style="flex:1;padding:0.4rem 0.6rem;border-bottom:3px solid var(--rd-good, #16a34a);">yes → 200 · the record</span>
<span style="flex:1;padding:0.4rem 0.6rem;border-bottom:3px solid var(--rd-bad, #dc2626);">no → 403 · refused</span>
</div>

That's why hiding a button isn't access control. Removing a link changes what a user is invited to do, not what the server does when someone types the address.

**Three common forms:**

- **IDOR** means changing an ID returns someone else's record. First American Financial exposed about 885 million documents this way in 2019.
- **Forced browsing** means requesting a page the user was never shown, like `/admin`.
- **Parameter tampering** means sending a value the server should decide, like a role.

```sort
prompt: Three reports came in about the client portal. Name the flaw behind each.
level: 3
IDOR: Changing /statements?id=10451 to 10452 shows another client's statement
Forced browsing: A regular user types /admin and the admin page loads
Parameter tampering: The sign-up form sends role=admin and the server accepts it
```

**Controls:** server-side checks, deny by default and ignoring what the user shouldn't set.

- **Check on the server every time,** taking identity from the session and confirming ownership of each item.
- **Deny by default,** so a new feature is closed until a rule opens it.
- **Ignore fields the user shouldn't set,** like role, price or account number.
- **Log refused requests,** because a run of 403s from one source is often the first sign of probing.

### When a user reports it

1. Ask them not to try any more addresses.
2. Record the address, the time, their account and whose data appeared.
3. Don't reproduce it yourself on the live system.
4. Escalate to security right away, since exposed client data can start legal deadlines.

Testing this on any system without written permission is unauthorized access, even if you only looked. Practice on the PortSwigger Web Security Academy labs instead.

**Signs of probing in the logs:** item numbers requested in sequence, a regular user getting 200 instead of 403 on admin pages, a rise in 403s from one source, and a field like `role` the normal page never sends.

```check
prompt: A developer says the admin page is safe because its link only appears in the menu for admins. What would you check?
level: 2
* Whether the server checks the role when the admin address is requested directly :: On an authorized test system, sign in as an ordinary user, type the admin address and expect a 403.
Whether the link is hidden for every non-admin role :: Hiding the link was never the protection. The server's check is.
Whether the admin page uses HTTPS :: Encryption protects the traffic, not who is allowed to load the page.
why: If the page loads for an ordinary user, hiding the link was the only thing protecting it.
```

<div class="pv-ref">
<p class="pv-ref__term">Authentication vs authorization</p>
<dl>
<dt>Authentication</dt><dd>Proving who you are (password plus MFA) · event 4624 success, 4625 fail</dd>
<dt>Authorization</dt><dd>What you are allowed to reach, granted through groups</dd>
<dt>Access control</dt><dd>The server enforcing authorization on every request</dd>
<dt>Broken when</dt><dd>You are signed in correctly but can reach something you should not, like changing an ID in a URL</dd>
</dl>
</div>
