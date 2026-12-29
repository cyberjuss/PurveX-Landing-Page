```predict
prompt: An attacker adds an ordinary help desk account to Server Admins. Why is that persistence?
* Because the account keeps admin rights after the attacker's own way in is closed :: The attacker only needs that account's password, and the extra rights stay until someone notices.
Because adding someone to a group logs differently than creating a new account does :: Group membership changes are audited just like account creation, when the right auditing is on. What makes this persistence is that it survives the obvious fixes, closing the attacker's original foothold or resetting its password, since the help desk account keeps its new rights regardless.
why: A group membership is persistence with nothing on disk. It survives reboots, password resets of other accounts, and antivirus scans, because nothing ever runs.
```

### Persistence Through Accounts
<!-- art: keys -->

The quietest persistence is **not a program at all**. If an attacker can create an account, or give an existing one more rights, they can come back any time as a normal user. No malware scanner will find it, because there is nothing to scan.

ATT&CK splits it into two techniques:

- **Create Account (T1136)**, a new account, often named to look like a service or a temp worker. In a domain this is Domain Account (T1136.002)
- **Account Manipulation (T1098)**, changes to an account that already exists, such as adding it to an admin group, adding a password that never expires, or turning a disabled account back on

The second is often harder to see, because the account itself is real and has a real owner. Only the change is wrong.

### The Events That Record It

Active Directory changes are recorded on the domain controller when Account Management auditing is on, which it is by default on modern Windows Server:

| Event | What happened |
| :---- | :---- |
| 4720 | A user account was created |
| 4722 | A user account was enabled |
| 4728 | A member was added to a security-enabled global group |
| 4732 | A member was added to a security-enabled local group |
| 4756 | A member was added to a security-enabled universal group |
| 4738 | A user account was changed |

Each event names **who made the change** as well as what changed, which is exactly what you want. If the account that made the change is the one the attacker signed in as, you have tied the persistence back to the initial access.

```check
prompt: Server Admins is a global security group. Which event records a member being added to it?
level: 2
* 4728 :: 4728 is the global-group version. Local and universal groups have their own IDs.
4732 :: That is for local groups, such as those on a single server.
4720 :: That records a new account being created, not a group membership.
why: Group changes have a separate event for each group scope. Knowing which one to filter for saves a lot of scrolling.
```

### Telling Persistence from Paperwork

Most group changes are legitimate. Someone changes role, a project needs access, an admin fixes a mistake. What separates persistence from ordinary work is the paperwork around it:

- **Is there a change ticket or an HR record** for the grant?
- **Does the person's job need it?** A support specialist rarely needs server admin rights.
- **When did it happen?** A grant in the same week as an intrusion deserves suspicion.
- **Who made it?** An account nobody expected to be making changes is a lead in itself.

When the answers do not add up, remove the privilege first and ask questions after. Removing a membership is quick to reverse if it turns out to be legitimate, while leaving it in place gives an attacker admin rights for as long as the questions take.

```check
prompt: An IT support account was added to Server Admins this week. There is no change ticket. The account's owner is on leave. What do you do?
level: 2
* Remove it from Server Admins now, keep the account, and ask its owner and IT about the grant :: Quick to reverse if it was legitimate, and it closes the access straight away.
Delete the account :: That destroys the evidence of who made the change and may break legitimate work.
Wait for the owner to come back from leave :: Every day of waiting is a day the attacker keeps admin rights.
why: The privilege is the risk, not the account. Removing just the privilege contains the threat while keeping everything the investigation needs.
```
