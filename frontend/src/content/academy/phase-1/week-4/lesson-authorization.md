```predict
prompt: A service account, svc-backup-job, needs to read the backup folders every night. What access should it hold?
* Only the backup folders, and nothing else :: Least privilege gives an account exactly what its job needs. A backup job has no reason to reach anything beyond the backups.
Admin rights, so it never hits a permission error :: Broad access on a service account is exactly what an attacker inherits the moment they take it over.
why: Whoever grants access decides the damage in advance. Least privilege keeps a stolen or misused account from reaching past its one job.
```

### Authorization

Once authentication settles who you are, authorization decides what you may reach. It applies equally to a real employee and to an attacker signed in as one, so whoever grants access is deciding the damage in advance. When it fails:

<ul>
<li>People reach data their job never needed</li>
<li>A stolen account reaches far more than it should</li>
<li>Nothing errors, so it builds up quietly over years</li>
</ul>

**Principles:** least privilege, need to know and separation of duties.

- **Least privilege** gives each account only the access its job needs.
- **Need to know** gives access to specific data only while a task needs it.
- **Separation of duties** means no one person controls a sensitive process end to end, so fraud needs two people.

```match
prompt: Which principle is each PurveX rule enforcing?
level: 2
Least privilege = svc-backup-job can read the backup folders and nothing else
Need to know = Morgan gets the audit folder only while this quarter's filing is open
Separation of duties = Jordan can enter a wire, but someone else has to approve it
```

### Roles, not people

Permissions go to **security groups**, and people join the group for their role. A job change becomes a group change, and an account's reach can be read from its memberships. PurveX has one group per department, like `Compliance Users`, plus `IT Admins` for admin rights.

Admin power is split into three levels so the most dangerous rights sit with the fewest people:

| Level | Controls | Must never touch |
|---|---|---|
| Domain Admin | The domain controller and Active Directory | Nothing above it |
| Server Admin | Application and file servers | The domain controller |
| Helpdesk | Workstations and password resets | Servers or the domain controller |

```sort
prompt: Who should handle each request?
level: 2
Level 1 · Domain Admin: Change who sits in Domain Admins | Create a new department OU
Level 2 · Server Admin: Patch the file server | Restart the reporting application
Level 3 · Helpdesk: Reset Riley's password | Fix the printer on IT-WKS01
```

**Reading access:** `Get-ADPrincipalGroupMembership taylor.osei` or the **Member Of** tab lists an account's groups. On a shared folder the stricter of **share** and **NTFS** permissions wins over the network, and the **Effective Access** tab shows the result for a named user.

### Common failures

- **Privilege creep.** Someone changes roles and keeps the old groups. Remove old access in the same change that grants the new.
- **Stale accounts.** Leavers whose accounts stay enabled, like the unused VPN account behind Colonial Pipeline.
- **Admin accounts for daily work.** Every routine action becomes a privileged one. Use a separate admin account.
- **Over-privileged service accounts.** `svc-backup-job` should read backups and nothing else.
- **Unreviewed groups.** Regular access reviews catch what single tickets miss.

```match
prompt: The access review found these. Name the failure in each.
level: 3
Privilege creep = Taylor moved to Compliance and still has Operations Users
Stale account = An intern's account is still enabled six months after they left
Admin account for daily work = Alex reads email while signed in to their admin account
Over-privileged service account = svc-backup-job signs in to the desktop and holds Domain Admin
```

### Logs

| Event ID | Meaning |
|---|---|
| 4728 | Added to a security-enabled global group |
| 4732 | Added to a security-enabled local group |
| 4672 | Special privileges at sign-in, usually an admin |

**Escalate** an addition to `IT Admins` or `Domain Admins` with no matching ticket, an account added and quickly removed, or a help desk account signing in to servers.

```check
prompt: svc-backup-job shows up in a 4624 event with logon type 10, a Remote Desktop sign-in. What does that tell you?
level: 3
* Someone is using the service account interactively, which is misuse or a compromise :: The job never needs a desktop. Check where it came from, its groups and any recent password change, then escalate.
The backup ran normally overnight :: A backup job doesn't sit at a remote desktop.
An admin was testing the backup :: Admins shouldn't sign in as a service account, so this still needs checking.
why: An attacker in a service account often has far more access than a person would.
```

<div class="pv-ref">
<p class="pv-ref__term">Authorization</p>
<dl>
<dt>Is</dt><dd>What an identity is allowed to reach</dd><dt>Granted through</dt><dd>Groups, never account by account</dd><dt>Least privilege</dt><dd>Only the access a job needs, nothing left over</dd><dt>Signal</dt><dd>Access that outlived its reason, like an audit that ended months ago</dd></dl>
</div>
